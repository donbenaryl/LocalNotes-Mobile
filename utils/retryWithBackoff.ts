export interface RetryWithBackoffOptions<T> {
  /** Total attempts including the first. */
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Return true to try again for this result. Throwing is treated as "not retryable". */
  shouldRetry: (result: T, attempt: number) => boolean;
  /** Injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
  /** Injectable for tests; returns [0, 1). */
  random?: () => number;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Exponential backoff with full jitter: delay in [0, min(maxDelay, base * 2^(attempt-1))]. */
export function computeBackoffDelay(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  random: () => number,
): number {
  const ceiling = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
  return Math.round(ceiling * random());
}

/**
 * Runs `fn` until `shouldRetry` says the result is final or attempts run out.
 * Returns the last result either way (callers inspect it, as the HTTP layer returns {data, error}).
 */
export async function retryWithBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryWithBackoffOptions<T>,
): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelayMs = 1000,
    maxDelayMs = 8000,
    shouldRetry,
    sleep = defaultSleep,
    random = Math.random,
  } = options;

  let attempt = 1;
  for (;;) {
    const result = await fn(attempt);
    if (attempt >= maxAttempts || !shouldRetry(result, attempt)) return result;
    await sleep(computeBackoffDelay(attempt, baseDelayMs, maxDelayMs, random));
    attempt += 1;
  }
}
