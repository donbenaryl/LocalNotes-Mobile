export type ShareAppKey =
  | 'whatsapp'
  | 'messenger'
  | 'sms'
  | 'facebook'
  | 'x'
  | 'instagram';

interface BuildShareAppUrlInput {
  /** Full share text (title + url, or whichever parts are available). */
  message: string;
  /** Web URL being shared, when one exists. */
  url: string | null;
  platform: 'ios' | 'android' | string;
}

/**
 * Probe URLs for `Linking.canOpenURL`: apps that use a custom scheme can only be opened
 * when installed (scheme must be listed in LSApplicationQueriesSchemes / Android queries).
 */
export const INSTALL_CHECK_URLS: Partial<Record<ShareAppKey, string>> = {
  whatsapp: 'whatsapp://send',
  messenger: 'fb-messenger://',
  instagram: 'instagram://',
};

/**
 * Deep link / share URL for a social app, or `null` when the app can't take this payload
 * (caller should fall back to the native share sheet).
 */
export function buildShareAppUrl(
  app: ShareAppKey,
  { message, url, platform }: BuildShareAppUrlInput,
): string | null {
  const text = encodeURIComponent(message);
  const link = url ? encodeURIComponent(url) : null;

  switch (app) {
    case 'whatsapp':
      return `whatsapp://send?text=${text}`;
    case 'messenger':
      return link ? `fb-messenger://share?link=${link}` : null;
    case 'sms':
      return `sms:${platform === 'ios' ? '&' : '?'}body=${text}`;
    case 'facebook':
      return link ? `https://www.facebook.com/sharer/sharer.php?u=${link}` : null;
    case 'x':
      return `https://twitter.com/intent/tweet?text=${text}`;
    case 'instagram':
      // Undocumented but widely used: opens Instagram Direct's recipient picker with the text.
      return `instagram://sharesheet?text=${text}`;
  }
}
