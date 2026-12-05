import axios from 'axios';
import type {
  AxiosInstance,
  AxiosResponse,
  CreateAxiosDefaults,
  InternalAxiosRequestConfig,
} from 'axios';
import { router } from 'expo-router';
import { getApiBaseUrl } from './environment.config';
import { useAuthStore } from '../stores/useAuthStore';
import { retryWithBackoff } from '../utils/retryWithBackoff';

const API_TIMEOUT_MS = 15_000;
/** Multipart uploads (photos, PDFs) need far longer than JSON calls on cellular. */
export const UPLOAD_TIMEOUT_MS = 60_000;
const UPLOAD_MAX_ATTEMPTS = 3;
const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);
const SERVER_ERROR_MESSAGE = 'Request failed. Please try again later';

type HttpServiceConstructorParams = CreateAxiosDefaults<unknown>;

type HttpServiceParams<DTO, DQO> = {
  path: string;
  method: 'post' | 'get' | 'delete' | 'put' | 'patch';
  body?: DTO;
  query?: DQO;
  /** Per-request override of the instance timeout (ms). */
  timeout?: number;
  /** Extra headers for this request only. */
  headers?: Record<string, string>;
  options?: {
    handleError?: boolean;
    throwError?: boolean;
  };
};

export type HttpServiceResolverError = {
  message: string;
  statusCode: number;
  /** True for transient failures (no response / timeout / 429 / 502-504) that are safe to retry. */
  retryable?: boolean;
};

export type HttpServiceResolverData<T = null> = {
  data: T;
  message: string;
  pagination?: {
    total: number;
    next: number;
    page: number;
  };
};

export type HttpServiceResolverDTO<T> = Promise<{
  data: HttpServiceResolverData<T> | null;
  error: HttpServiceResolverError | null;
}>;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

type RefreshQueueEntry = (token: string) => void;

let isRefreshing = false;
let refreshQueue: RefreshQueueEntry[] = [];

function drainQueue(token: string): void {
  refreshQueue.forEach((resolve) => resolve(token));
  refreshQueue = [];
}

async function forceLogout(): Promise<void> {
  await useAuthStore.getState().clearAuth();
  router.replace('/welcome');
}

async function attemptTokenRefresh(): Promise<string> {
  const storedRefresh = useAuthStore.getState().refreshToken;
  if (!storedRefresh) throw new Error('No refresh token available');

  const { data } = await axios.post<{ data: { access: string } }>(
    `${getApiBaseUrl()}/accounts/token/refresh`,
    { refresh_token: storedRefresh },
    { timeout: API_TIMEOUT_MS },
  );

  const newAccessToken = data.data.access;
  await useAuthStore.getState().setAccessToken(newAccessToken);
  return newAccessToken;
}

function attachUnauthorizedInterceptor(instance: AxiosInstance): void {
  instance.interceptors.response.use(
    (config) => config,
    async (error: unknown) => {
      if (!axios.isAxiosError(error) || !error.config) {
        return Promise.reject(error);
      }

      const config = error.config as RetryableRequestConfig;

      if (error.response?.status !== 401 || config._retry) {
        return Promise.reject(error);
      }

      // If a refresh is already in flight, queue this request to retry once it resolves.
      if (isRefreshing) {
        return new Promise<AxiosResponse>((resolve, reject) => {
          refreshQueue.push((token) => {
            config._retry = true;
            config.headers['Authorization'] = `Bearer ${token}`;
            resolve(instance(config));
          });
          // Attach a reject path so the queue entry doesn't silently hang.
          setTimeout(() => reject(error), 10_000);
        });
      }

      config._retry = true;
      isRefreshing = true;

      try {
        const newToken = await attemptTokenRefresh();
        drainQueue(newToken);
        config.headers['Authorization'] = `Bearer ${newToken}`;
        return instance(config);
      } catch {
        refreshQueue = [];
        await forceLogout();
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    },
  );
}

function createIdempotencyKey(): string {
  const random = () => Math.random().toString(36).slice(2, 12);
  return `${Date.now().toString(36)}-${random()}${random()}`;
}

export class HttpService {
  protected axiosInstance: () => AxiosInstance;

  constructor(
    params: () => HttpServiceConstructorParams,
    setupInterceptors?: (instance: AxiosInstance) => void,
  ) {
    this.axiosInstance = () => {
      const instance = axios.create(params());
      setupInterceptors?.(instance);
      attachUnauthorizedInterceptor(instance);
      return instance;
    };
  }

  private async resolver<T>(
    fn: Promise<AxiosResponse>,
  ): HttpServiceResolverDTO<T> {
    let data: HttpServiceResolverData<T> | null = null;
    let error: null | HttpServiceResolverError = null;

    try {
      const { data: apiResponse } = await fn;
      data = apiResponse;
    } catch (_error: unknown) {
      if (axios.isAxiosError(_error) && _error.response?.status === 500) {
        error = { message: SERVER_ERROR_MESSAGE, statusCode: 500 };
      } else if (axios.isAxiosError(_error)) {
        // No response at all (timeout, dropped connection) or a transient gateway status.
        const status = _error.response?.status;
        const retryable = status === undefined || RETRYABLE_STATUS_CODES.has(status);
        const rawBody: unknown = _error.response?.data;
        // Gateway/server failures can return an HTML or text body; only trust JSON objects.
        const body =
          rawBody && typeof rawBody === 'object'
            ? (rawBody as Partial<HttpServiceResolverError>)
            : undefined;
        // Backend error bodies carry no status; fill it from the HTTP response.
        error = body
          ? {
              ...body,
              message: body.message ?? _error.message,
              statusCode:
                typeof body.statusCode === 'number'
                  ? body.statusCode
                  : (_error.response?.status ?? 400),
              retryable,
            }
          : { message: _error.message, statusCode: 400, retryable };
      } else {
        error = { message: 'Unknown error', statusCode: 400 };
      }
    }
    return { data, error };
  }

  protected async SendRequest<
    DAO,
    DTO = unknown,
    DQO = unknown,
  >(params: HttpServiceParams<DTO, DQO>) {
    type AxiosMethod = (
      url: string,
      dataOrConfig?: unknown,
      config?: unknown,
    ) => Promise<AxiosResponse>;
    const method = this.axiosInstance()[params.method] as AxiosMethod;

    const isDelete = params.method === 'delete';
    const timeoutConfig = {
      ...(params.timeout !== undefined ? { timeout: params.timeout } : {}),
      ...(params.headers ? { headers: params.headers } : {}),
    };
    const requestArgs: [string, unknown?, unknown?] = isDelete
      ? [params.path, { data: params.body, params: params.query ?? {}, ...timeoutConfig }]
      : [
          params.path,
          params.body
            ? params.body
            : { params: params.query ?? {}, ...timeoutConfig },
          params.body && (params.query || Object.keys(timeoutConfig).length > 0)
            ? { ...(params.query ? { params: params.query } : {}), ...timeoutConfig }
            : undefined,
        ];

    const response = await this.resolver<DAO>(method(...requestArgs));

    if (response.error && params.options?.throwError) {
      throw response.error;
    }

    return response;
  }

  /**
   * Multipart upload with a long timeout and exponential-backoff retry on transient failures
   * (timeout / dropped connection / 429 / 502-504). `buildBody` is called per attempt because
   * React Native FormData streams from file URIs and is not safe to reuse after a failed send.
   */
  protected async SendUploadRequest<DAO, DQO = unknown>(params: {
    path: string;
    method?: 'post' | 'patch' | 'put';
    buildBody: () => FormData;
    query?: DQO;
    timeout?: number;
  }) {
    // One key for all attempts of this upload: if an attempt timed out client-side but the server
    // still saved the file, the retry is replayed server-side instead of creating a duplicate.
    const idempotencyKey = createIdempotencyKey();
    return retryWithBackoff(
      () =>
        this.SendRequest<DAO, FormData, DQO>({
          headers: { 'Idempotency-Key': idempotencyKey },
          method: params.method ?? 'post',
          path: params.path,
          body: params.buildBody(),
          query: params.query,
          timeout: params.timeout ?? UPLOAD_TIMEOUT_MS,
        }),
      {
        maxAttempts: UPLOAD_MAX_ATTEMPTS,
        shouldRetry: (result) => Boolean(result.error?.retryable),
      },
    );
  }
}

class AppHttpService extends HttpService {
  constructor(params: HttpServiceConstructorParams) {
    super(
      () => ({
        ...params,
        timeout: params.timeout ?? API_TIMEOUT_MS,
        baseURL: `${getApiBaseUrl()}${params.baseURL ?? ''}`,
        headers: {
          ...params.headers,
        },
      }),
      (instance) => {
        instance.interceptors.request.use((config) => {
          const token = useAuthStore.getState().token;
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
          return config;
        });
      },
    );
  }
}

class PublicHttpService extends HttpService {
  constructor(params: HttpServiceConstructorParams) {
    super(() => ({
      ...params,
      timeout: params.timeout ?? API_TIMEOUT_MS,
      baseURL: `${getApiBaseUrl()}${params.baseURL ?? ''}`,
      headers: {
        ...params.headers,
      },
    }));
  }
}

export { PublicHttpService, AppHttpService };
