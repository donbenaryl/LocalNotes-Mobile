/**
 * Helpers for opening the web app already signed in. A one-time code (never a
 * JWT) travels in the URL fragment, so it is not sent to servers or logged.
 * Every failure falls back to the plain web URL: handoff is best-effort.
 */

export const HANDOFF_MINT_TIMEOUT_MS = 3000;

/** Returns a one-time code for `next`, or null when it could not be created. */
export type MintHandoffCode = (next: string) => Promise<string | null>;

export function buildHandoffUrl(webBase: string, code: string, next: string): string {
  return `${webBase}/auth/handoff#code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

/**
 * Resolves the URL to open for a web `path` (starting with `/`, may include a
 * query). Uses the handoff URL when a code can be minted in time, otherwise the
 * plain URL.
 */
export async function resolveWebUrl(
  webBase: string,
  path: string,
  mint: MintHandoffCode | null,
  timeoutMs: number = HANDOFF_MINT_TIMEOUT_MS,
): Promise<string> {
  const plainUrl = `${webBase}${path}`;
  if (!mint) return plainUrl;
  const code = await withTimeout(mint(path), timeoutMs);
  return code ? buildHandoffUrl(webBase, code, path) : plainUrl;
}
