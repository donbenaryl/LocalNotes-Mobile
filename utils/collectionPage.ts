import type { HttpServiceResolverDTO } from "@/http";

export interface CollectionPage<T> {
  items: T[];
  next: number | null;
}

/** Unwrap a paginated service response into a page; throws on error so TanStack Query retries/flags it. */
export async function toCollectionPage<T>(
  request: HttpServiceResolverDTO<T[]>,
): Promise<CollectionPage<T>> {
  const response = await request;
  if (response.error) {
    throw new Error(response.error.message);
  }
  return {
    items: response.data?.data ?? [],
    next: response.data?.pagination?.next ?? null,
  };
}

/** Unwrap a single-object response; throws on error or empty body. */
export async function unwrapCollectionResult<T>(
  request: HttpServiceResolverDTO<T>,
  fallbackMessage: string,
): Promise<T> {
  const response = await request;
  if (response.error || response.data?.data == null) {
    throw new Error(response.error?.message ?? fallbackMessage);
  }
  return response.data.data;
}
