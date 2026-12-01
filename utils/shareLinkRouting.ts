export type ShareLinkKind =
  | 'list'
  | 'profile'
  | 'business'
  | 'offer'
  | 'pick'
  | 'smart-pick';

export interface ShareLinkTarget {
  kind: ShareLinkKind;
  id: string;
}

const WEB_HOSTS = new Set(['localnotesapp.com', 'www.localnotesapp.com']);
const WEB_ORIGIN = 'https://localnotesapp.com';
const APP_SCHEME_PROTOCOL = 'localnotes:';

/** Web path prefixes the OS should hand to the app (used by app.config.ts intent filters). */
export const SHARE_LINK_PATH_PREFIXES = [
  '/list',
  '/user',
  '/businesses',
  '/offers',
  '/explore',
  '/smart-pick',
] as const;

/**
 * expo-router's `redirectSystemPath` can hand us a full URL, a path ("/list/abc") or even a path
 * without the leading slash ("explore?pick_id=1"), so anything that is not an absolute URL is
 * resolved against the web origin.
 */
function toUrl(input: string): URL | null {
  try {
    return new URL(input);
  } catch {
    // fall through to relative resolution
  }
  try {
    return new URL(input.replace(/^\/+/, ''), `${WEB_ORIGIN}/`);
  } catch {
    return null;
  }
}

function cleanId(value: string | null | undefined): string | null {
  const id = value?.trim();
  return id ? id : null;
}

function segmentAfter(segments: string[], name: string): string | null {
  return segments[0] === name ? cleanId(segments[1]) : null;
}

/**
 * Parses a LocalNotes web share URL (or `localnotes://` equivalent) into an in-app target.
 * Returns null for anything that is not a recognised entity link, so callers can fall back
 * to the web.
 */
export function parseShareUrl(rawUrl: string | null | undefined): ShareLinkTarget | null {
  const input = rawUrl?.trim();
  if (!input) return null;

  const url = toUrl(input);
  if (!url) return null;

  const isWeb =
    (url.protocol === 'https:' || url.protocol === 'http:') && WEB_HOSTS.has(url.hostname);
  const isAppScheme = url.protocol === APP_SCHEME_PROTOCOL;
  if (!isWeb && !isAppScheme) return null;

  // For `localnotes://list/123` the first segment lands in `host`, not `pathname`.
  const rawPath = isAppScheme ? `${url.hostname}${url.pathname}` : url.pathname;
  const segments = rawPath.split('/').filter(Boolean);

  const list = segmentAfter(segments, 'list');
  if (list) return { kind: 'list', id: list };

  const user = segmentAfter(segments, 'user');
  if (user) return { kind: 'profile', id: user };

  const business = segmentAfter(segments, 'businesses');
  if (business) return { kind: 'business', id: business };

  const smartPick = segmentAfter(segments, 'smart-pick');
  if (smartPick) return { kind: 'smart-pick', id: smartPick };

  if (segments[0] === 'offers') {
    const id = cleanId(url.searchParams.get('id'));
    if (id) return { kind: 'offer', id };
  }

  if (segments[0] === 'explore') {
    const id = cleanId(url.searchParams.get('pick_id'));
    if (id) return { kind: 'pick', id };
  }

  return null;
}

/** Internal route that finishes opening a share target (see app/(app)/(stack)/open-shared). */
export function buildOpenSharedPath(target: ShareLinkTarget): string {
  return `/open-shared?kind=${target.kind}&id=${encodeURIComponent(target.id)}`;
}

const KINDS: readonly string[] = ['list', 'profile', 'business', 'offer', 'pick', 'smart-pick'];

export function parseShareTargetParams(
  kind: string | string[] | undefined,
  id: string | string[] | undefined,
): ShareLinkTarget | null {
  const k = Array.isArray(kind) ? kind[0] : kind;
  const i = cleanId(Array.isArray(id) ? id[0] : id);
  if (!k || !i || !KINDS.includes(k)) return null;
  return { kind: k as ShareLinkKind, id: i };
}
