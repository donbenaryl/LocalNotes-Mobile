import { computeBackoffDelay, retryWithBackoff } from "./retryWithBackoff";

const noSleep = () => Promise.resolve();

describe("computeBackoffDelay", () => {
  it("doubles the ceiling per attempt and caps at max", () => {
    expect(computeBackoffDelay(1, 1000, 8000, () => 1)).toBe(1000);
    expect(computeBackoffDelay(2, 1000, 8000, () => 1)).toBe(2000);
    expect(computeBackoffDelay(5, 1000, 8000, () => 1)).toBe(8000);
  });

  it("applies jitter", () => {
    expect(computeBackoffDelay(2, 1000, 8000, () => 0.5)).toBe(1000);
    expect(computeBackoffDelay(2, 1000, 8000, () => 0)).toBe(0);
  });
});

describe("retryWithBackoff", () => {
  it("returns immediately when the result is final", async () => {
    const fn = jest.fn<Promise<{ error: string | null }>, [number]>().mockResolvedValue({ error: null });
    const result = await retryWithBackoff(fn, { shouldRetry: (r) => r.error !== null, sleep: noSleep });
    expect(result).toEqual({ error: null });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries until success", async () => {
    const fn = jest
      .fn<Promise<{ error: string | null }>, [number]>()
      .mockResolvedValueOnce({ error: "timeout" })
      .mockResolvedValueOnce({ error: "timeout" })
      .mockResolvedValueOnce({ error: null });
    const sleep = jest.fn().mockResolvedValue(undefined);
    const result = await retryWithBackoff(fn, { shouldRetry: (r) => r.error !== null, sleep, random: () => 1 });
    expect(result).toEqual({ error: null });
    expect(fn).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([1000, 2000]);
  });

  it("stops at maxAttempts and returns the last failure", async () => {
    const fn = jest.fn().mockResolvedValue({ error: "timeout" });
    const result = await retryWithBackoff(fn, {
      maxAttempts: 3,
      shouldRetry: () => true,
      sleep: noSleep,
    });
    expect(result).toEqual({ error: "timeout" });
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry when shouldRetry is false", async () => {
    const fn = jest.fn().mockResolvedValue({ error: "bad request" });
    await retryWithBackoff(fn, { shouldRetry: () => false, sleep: noSleep });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("passes the attempt number so callers can rebuild bodies", async () => {
    const attempts: number[] = [];
    await retryWithBackoff(
      async (attempt) => {
        attempts.push(attempt);
        return attempt;
      },
      { shouldRetry: (n) => n < 3, sleep: noSleep },
    );
    expect(attempts).toEqual([1, 2, 3]);
  });
});
