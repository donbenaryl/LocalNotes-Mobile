import type { DowngradeStatusDAO } from '@/http/account-api/types';

/**
 * `hasPassword` is undefined while the profile loads; nothing can be submitted until
 * it is known. Google/Apple-only accounts (`false`) need no password.
 */
export function canSubmitDowngrade({
  hasPassword,
  password,
}: {
  hasPassword: boolean | undefined;
  password: string;
}): boolean {
  if (hasPassword === undefined) return false;
  return !hasPassword || password.trim().length > 0;
}

/** The password is sent only for accounts that have one, and never altered. */
export function buildDowngradeDTO({
  hasPassword,
  password,
}: {
  hasPassword: boolean | undefined;
  password: string;
}): { password?: string } {
  return hasPassword ? { password } : {};
}

/** Localised date for the switch, or null when the backend doesn't know it yet. */
export function formatDowngradeDate(
  effectiveDate: DowngradeStatusDAO['effective_date'] | undefined,
  locale: string,
): string | null {
  if (!effectiveDate) return null;
  const date = new Date(effectiveDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
}

/** The backend's reason for a 4xx; transport and server failures use the fallback. */
export function downgradeErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const { message, statusCode } = error as { message?: unknown; statusCode?: unknown };
    if (typeof statusCode === 'number' && statusCode < 500 && typeof message === 'string') {
      return message || fallback;
    }
  }
  return fallback;
}

/** Query keys that only make sense for a business account. */
export function isBusinessQueryKey(queryKey: readonly unknown[]): boolean {
  const [root] = queryKey;
  return typeof root === 'string' && (root.startsWith('business') || root === 'profile-business-lists');
}
