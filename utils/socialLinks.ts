export type SocialNetwork =
  | "instagram"
  | "tiktok"
  | "x"
  | "youtube"
  | "facebook"
  | "linkedin";

/** Networks shown as icons on profiles. */
export type DisplaySocialNetwork = SocialNetwork;

/** Username-only input rules for a network (the app builds the profile URL itself). */
export interface SocialUsernameConfig {
  /** Everything before the username in the stored profile URL. */
  urlPrefix: string;
  /** One allowed username character (used to build the pattern and to name bad characters). */
  allowedChars: RegExp;
  minLength: number;
  maxLength: number;
  /** i18n key for the "letters, numbers, ..." phrase shown in error messages. */
  allowedKey: string;
}

export interface SocialNetworkConfig {
  key: SocialNetwork;
  /** i18n key for the network name. */
  labelKey: string;
  placeholder: string;
  /** Allowed hostnames, matching the backend allowlist (www./m. prefixes accepted). */
  hosts: readonly string[];
  /** Present when users type a username instead of a URL. */
  username?: SocialUsernameConfig;
}

export const SOCIAL_NETWORKS: readonly SocialNetworkConfig[] = [
  {
    key: "instagram",
    labelKey: "editProfile.social.instagram",
    placeholder: "@username",
    hosts: ["instagram.com"],
    username: {
      urlPrefix: "https://instagram.com/",
      allowedChars: /[A-Za-z0-9._]/,
      minLength: 1,
      maxLength: 30,
      allowedKey: "editProfile.social.allowed.instagram",
    },
  },
  {
    key: "tiktok",
    labelKey: "editProfile.social.tiktok",
    placeholder: "@username",
    hosts: ["tiktok.com"],
    username: {
      urlPrefix: "https://tiktok.com/@",
      allowedChars: /[A-Za-z0-9._]/,
      minLength: 1,
      maxLength: 24,
      allowedKey: "editProfile.social.allowed.tiktok",
    },
  },
  {
    key: "x",
    labelKey: "editProfile.social.x",
    placeholder: "@username",
    hosts: ["x.com", "twitter.com"],
    username: {
      urlPrefix: "https://x.com/",
      allowedChars: /[A-Za-z0-9_]/,
      minLength: 1,
      maxLength: 15,
      allowedKey: "editProfile.social.allowed.x",
    },
  },
  {
    key: "youtube",
    labelKey: "editProfile.social.youtube",
    placeholder: "@username",
    hosts: ["youtube.com", "youtu.be"],
    username: {
      urlPrefix: "https://youtube.com/@",
      allowedChars: /[A-Za-z0-9._-]/,
      minLength: 3,
      maxLength: 30,
      allowedKey: "editProfile.social.allowed.youtube",
    },
  },
  {
    key: "facebook",
    labelKey: "editProfile.social.facebook",
    placeholder: "@username",
    hosts: ["facebook.com", "fb.com"],
    username: {
      urlPrefix: "https://facebook.com/",
      allowedChars: /[A-Za-z0-9.]/,
      minLength: 5,
      maxLength: 50,
      allowedKey: "editProfile.social.allowed.facebook",
    },
  },
  {
    key: "linkedin",
    labelKey: "editProfile.social.linkedin",
    placeholder: "@username",
    hosts: ["linkedin.com"],
    username: {
      urlPrefix: "https://linkedin.com/in/",
      allowedChars: /[A-Za-z0-9-]/,
      minLength: 3,
      maxLength: 100,
      allowedKey: "editProfile.social.allowed.linkedin",
    },
  },
];

export const DISPLAY_SOCIAL_NETWORKS = SOCIAL_NETWORKS;

export type SocialValues = Record<SocialNetwork, string>;
export type BusinessSocialValues = SocialValues;

export const EMPTY_SOCIAL_VALUES: SocialValues = {
  instagram: "",
  tiktok: "",
  x: "",
  youtube: "",
  facebook: "",
  linkedin: "",
};

export const EMPTY_BUSINESS_SOCIAL_VALUES: BusinessSocialValues = {
  ...EMPTY_SOCIAL_VALUES,
};

export function getSocialNetworkConfig(
  network: SocialNetwork,
): SocialNetworkConfig {
  return SOCIAL_NETWORKS.find((n) => n.key === network) as SocialNetworkConfig;
}

/** Trim, upgrade http:// to https://, and add https:// when no scheme is given. */
export function normalizeSocialUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^http:\/\//i.test(trimmed)) return trimmed.replace(/^http:/i, "https:");
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^[^/]+:\d+(\/|$)/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

/** True when the (normalized) URL is https and its host belongs to the network. */
export function isValidSocialUrl(
  network: SocialNetwork,
  value: string,
): boolean {
  const url = normalizeSocialUrl(value);
  if (!url) return false;
  // Host is everything between https:// and the first / ? # (no userinfo allowed).
  const match = /^https:\/\/([^/?#\s@]+)(?:[/?#]|$)/i.exec(url);
  if (!match) return false;
  const hostWithPort = match[1].toLowerCase();
  const host = hostWithPort.replace(/:\d+$/, "").replace(/^(www|m)\./, "");
  const config = getSocialNetworkConfig(network);
  return config.hosts.includes(host);
}

/** Empty is valid (the link is optional). Otherwise the URL must match the network. */
export function validateSocialUrl(
  network: SocialNetwork,
  value: string,
): boolean {
  return !value.trim() || isValidSocialUrl(network, value);
}

export interface SocialLink {
  network: DisplaySocialNetwork;
  url: string;
}

/** Valid links only, in display order. */
export function getValidSocialLinks(
  source: Partial<Record<SocialNetwork, string | null | undefined>>,
): SocialLink[] {
  const links: SocialLink[] = [];
  for (const { key } of DISPLAY_SOCIAL_NETWORKS) {
    const raw = source[key];
    if (raw && isValidSocialUrl(key, raw)) {
      links.push({
        network: key as DisplaySocialNetwork,
        url: normalizeSocialUrl(raw),
      });
    }
  }
  return links;
}

// ---------------------------------------------------------------------------
// Username-only input. The backend keeps storing full URLs; the app converts.
// ---------------------------------------------------------------------------

/** First path segments that are content/system pages, never a profile name. */
const RESERVED_PATH_SEGMENTS = new Set([
  "p",
  "reel",
  "reels",
  "watch",
  "channel",
  "c",
  "user",
  "i",
  "intent",
  "share",
  "explore",
  "accounts",
  "video",
  "playlist",
  "shorts",
  "hashtag",
  "search",
  "profile.php",
  "pages",
  "groups",
  "people",
  "public",
  "sharer",
  "sharer.php",
  "events",
  "marketplace",
  "story.php",
  "photo",
  "photo.php",
  "permalink.php",
  "videos",
  "login",
  "dialog",
  "plugins",
]);

/** True when the value is a link (scheme, path, or bare host) rather than a username. */
function isLinkInput(network: SocialNetwork, value: string): boolean {
  const config = getSocialNetworkConfig(network);
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.includes("/")) return true;
  return config.hosts.includes(value.toLowerCase().replace(/^(www|m)\./, ""));
}

export function isUsernameNetwork(network: SocialNetwork): boolean {
  return !!getSocialNetworkConfig(network).username;
}

/**
 * Reduce whatever the user typed or pasted to a bare username:
 * `@zaid`, ` zaid `, `instagram.com/zaid/`, `https://www.instagram.com/zaid?igsh=x` -> `zaid`.
 * Links that are not a plain profile (`/company/x`, `/p/abc`, `profile.php?id=1`) are kept
 * as typed, and a URL on another network's host is returned unchanged so validation rejects it.
 */
export function extractSocialUsername(
  network: SocialNetwork,
  input: string,
): string {
  const config = getSocialNetworkConfig(network);
  if (!config.username) return input;

  const trimmed = input.trim();
  if (!trimmed) return "";

  const withoutScheme = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const hostEnd = withoutScheme.search(/[/?#]/);
  const hostPart = (
    hostEnd === -1 ? withoutScheme : withoutScheme.slice(0, hostEnd)
  )
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^(www|m)\./, "");

  if (config.hosts.includes(hostPart)) {
    const rest = hostEnd === -1 ? "" : withoutScheme.slice(hostEnd);
    const path = rest.replace(/^[/?#]+/, "").split(/[?#]/)[0];
    const segments = path.split("/").filter(Boolean);
    if (network === "linkedin") {
      return segments.length === 2 && segments[0].toLowerCase() === "in"
        ? segments[1]
        : trimmed;
    }
    const first = (segments[0] ?? "").replace(/^@+/, "");
    const plain =
      segments.length === 1 &&
      first &&
      !RESERVED_PATH_SEGMENTS.has(first.toLowerCase());
    return plain ? first : trimmed;
  }

  // A scheme or a path separator means it was meant as a URL (wrong host): keep as is.
  if (withoutScheme !== trimmed || /[/?#]/.test(trimmed)) return trimmed;

  return trimmed.replace(/\s+/g, "").replace(/^@+/, "");
}

/** True when the (already extracted) username fits the network's rules. */
export function isValidSocialUsername(
  network: SocialNetwork,
  username: string,
): boolean {
  const rules = getSocialNetworkConfig(network).username;
  if (!rules) return false;
  return (
    username.length >= rules.minLength &&
    username.length <= rules.maxLength &&
    [...username].every((c) => rules.allowedChars.test(c))
  );
}

/** Profile URL for a username, or "" when the network has no username input. */
export function buildSocialUrl(
  network: SocialNetwork,
  username: string,
): string {
  const config = getSocialNetworkConfig(network);
  return config.username ? `${config.username.urlPrefix}${username}` : "";
}

export interface SocialInputError {
  /** i18n key under editProfile.validation.social. */
  key: string;
  params: Record<string, string | number>;
}

function hostOf(link: string): string {
  const withoutScheme = link.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const end = withoutScheme.search(/[/?#]/);
  return (end === -1 ? withoutScheme : withoutScheme.slice(0, end))
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^(www|m)\./, "");
}

/** Why the input is invalid (reason key + values for the message), or null when valid or empty. */
export function getSocialInputError(
  network: SocialNetwork,
  raw: string,
): SocialInputError | null {
  if (!raw.trim()) return null;
  const config = getSocialNetworkConfig(network);
  const rules = config.username;
  if (!rules) return null;
  const host = config.hosts[0];
  const extracted = extractSocialUsername(network, raw);

  if (isLinkInput(network, extracted)) {
    if (!config.hosts.includes(hostOf(extracted))) {
      return { key: "editProfile.validation.social.wrongHost", params: { host } };
    }
    // A bare host (facebook.com) points at no profile.
    const hasPath = /^[^/?#]+\/[^?#\s]/.test(
      extracted.replace(/^[a-z][a-z0-9+.-]*:\/\//i, ""),
    );
    if (!hasPath) {
      return { key: "editProfile.validation.social.noProfile", params: { host } };
    }
    return isValidSocialUrl(network, extracted)
      ? null
      : { key: "editProfile.validation.social.wrongHost", params: { host } };
  }

  const bad = [...new Set([...extracted].filter((c) => !rules.allowedChars.test(c)))];
  if (bad.length > 0) {
    return {
      key: "editProfile.validation.social.invalidChars",
      params: { chars: bad.join(" ") },
    };
  }
  if (extracted.length < rules.minLength) {
    return {
      key: "editProfile.validation.social.tooShort",
      params: { min: rules.minLength },
    };
  }
  if (extracted.length > rules.maxLength) {
    return {
      key: "editProfile.validation.social.tooLong",
      params: { max: rules.maxLength, length: extracted.length },
    };
  }
  return null;
}

/** Empty is valid. Otherwise the input must be a valid username or a link on the network. */
export function validateSocialInput(
  network: SocialNetwork,
  raw: string,
): boolean {
  return getSocialInputError(network, raw) === null;
}

/** Translated, specific error message for the input, or null when it is valid. */
export function describeSocialInputError(
  t: (key: string, options?: Record<string, unknown>) => string,
  network: SocialNetwork,
  raw: string,
): string | null {
  const error = getSocialInputError(network, raw);
  if (!error) return null;
  const config = getSocialNetworkConfig(network);
  return t(error.key, {
    ...error.params,
    network: t(config.labelKey),
    allowed: config.username ? t(config.username.allowedKey) : "",
  });
}

/** Form input -> value to store: a profile URL, or "" when empty. */
export function socialInputToUrl(network: SocialNetwork, raw: string): string {
  if (!raw.trim()) return "";
  if (!isUsernameNetwork(network)) return normalizeSocialUrl(raw);
  const extracted = extractSocialUsername(network, raw);
  if (isLinkInput(network, extracted)) return normalizeSocialUrl(extracted);
  return buildSocialUrl(network, extracted);
}

/** Stored URL -> form input: the bare username for plain profile links, else the full link. */
export function socialUrlToInput(
  network: SocialNetwork,
  stored: string | null | undefined,
): string {
  if (!stored) return "";
  return extractSocialUsername(network, stored);
}

/** What the field shows: `@username` for usernames, links and empty values as they are. */
export function formatSocialInputForDisplay(
  network: SocialNetwork,
  value: string,
): string {
  if (!value || isLinkInput(network, value)) return value;
  return `@${value}`;
}

/** Canonical stored form of an input, so `zaid` and its full link compare equal. */
function canonicalSocialUrl(network: SocialNetwork, value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return validateSocialInput(network, trimmed)
    ? socialInputToUrl(network, trimmed)
    : trimmed;
}

/** True when the form input differs from what is saved. */
export function isSocialInputDirty(
  network: SocialNetwork,
  input: string,
  saved: string | null | undefined,
): boolean {
  return canonicalSocialUrl(network, input) !== canonicalSocialUrl(network, saved ?? "");
}

/** Value to save for a field. Untouched fields keep the saved URL exactly as it was. */
export function resolveSocialUrlToSave(
  network: SocialNetwork,
  input: string,
  saved: string | null | undefined,
): string {
  if (!isSocialInputDirty(network, input, saved)) return saved ?? "";
  return socialInputToUrl(network, input);
}
