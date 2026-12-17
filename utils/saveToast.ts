/**
 * Helpers for save actions: the HTTP layer returns `{ data, error }` instead of
 * throwing, so callers must inspect `error` themselves. These helpers turn a
 * service result into a success / fail / error toast.
 */

export interface SaveServiceError {
  message?: string | null;
  statusCode?: number | null;
}

export interface SaveServiceResult {
  error?: SaveServiceError | null;
}

export interface SaveNotifier {
  success: (message: string) => void;
  error: (message: string) => void;
}

/** Thrown by `unwrapResult` so mutations can report API failures through `onError`. */
export class SaveError extends Error {
  readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'SaveError';
    this.statusCode = statusCode;
  }
}

const GENERIC_MESSAGE = /^(request failed|network error|unknown error|timeout)/i;

/**
 * Prefer the server's message for 4xx validation errors (it is user-facing);
 * use the translated fallback for 5xx, network, timeout and generic axios text.
 */
export function saveErrorMessage(
  error: SaveServiceError | Error | null | undefined,
  fallback: string,
): string {
  if (!error) return fallback;
  const message = error.message?.trim();
  if (!message || GENERIC_MESSAGE.test(message)) return fallback;
  const statusCode =
    'statusCode' in error && typeof error.statusCode === 'number'
      ? error.statusCode
      : undefined;
  if (statusCode !== undefined && (statusCode < 400 || statusCode >= 500)) {
    return fallback;
  }
  // Thrown JS errors without a status code (e.g. "Please select a location")
  // are not safe to show verbatim; only API 4xx messages are.
  if (statusCode === undefined) return fallback;
  return message;
}

/** Throws a `SaveError` when the service result carries an error; otherwise returns it. */
export function unwrapResult<T extends SaveServiceResult>(
  result: T,
  fallback: string,
): T {
  if (result.error) {
    throw new SaveError(
      saveErrorMessage(result.error, fallback),
      result.error.statusCode ?? undefined,
    );
  }
  return result;
}

interface RunSaveOptions {
  notify: SaveNotifier;
  successMessage?: string;
  errorMessage: string;
}

/**
 * Runs a save and toasts the outcome. Handles both an `{ error }` result
 * (API failure) and a thrown error (network / unexpected). Returns true on success.
 */
export async function runSave<T extends SaveServiceResult>(
  action: () => Promise<T>,
  { notify, successMessage, errorMessage }: RunSaveOptions,
): Promise<boolean> {
  try {
    const result = await action();
    if (result.error) {
      notify.error(saveErrorMessage(result.error, errorMessage));
      return false;
    }
    if (successMessage) notify.success(successMessage);
    return true;
  } catch {
    notify.error(errorMessage);
    return false;
  }
}
