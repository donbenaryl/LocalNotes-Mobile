/**
 * Drop-in replacement for `InteractionManager.runAfterInteractions`, which was removed
 * from react-native core (RN 0.88 / Expo SDK 58). Defers work until the JS thread is idle,
 * using `requestIdleCallback` (RN's recommended replacement) with a `setTimeout` fallback.
 */
export interface CancellableTask {
  cancel: () => void;
}

/** Max wait before the callback runs even if the thread never goes idle (ms). */
const IDLE_TIMEOUT_MS = 500;

export function runAfterInteractions(callback: () => void): CancellableTask {
  if (typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(() => callback(), { timeout: IDLE_TIMEOUT_MS });
    return { cancel: () => cancelIdleCallback(handle) };
  }
  const handle = setTimeout(callback, 0);
  return { cancel: () => clearTimeout(handle) };
}
