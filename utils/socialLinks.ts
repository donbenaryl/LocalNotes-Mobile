export type SocialNetwork =
  | "instagram"
  | "tiktok"
  | "x"
  | "youtube"
  | "facebook"
  | "linkedin";

/** Networks shown as icons on profiles. */
export type DisplaySocialNetwork = SocialNetwork;

export interface SocialNetworkConfig {
  key: SocialNetwork;
  /** i18n key for the network name. */
  labelKey: string;
  /** i18n key for the "invalid URL" message. */
  errorKey: string;
  placeholder: string;
  /** Allowed hostnames, matching the backend allowlist (www./m. prefixes accepted). */
  hosts: readonly string[];
}

export const SOCIAL_NETWORKS: readonly SocialNetworkConfig[] = [
  {
    key: "instagram",
    labelKey: "editProfile.social.instagram",
    errorKey: "editProfile.validation.instagramInvalid",
    placeholder: "https://instagram.com/username",
    hosts: ["instagram.com"],
  },
  {
    key: "tiktok",
    labelKey: "editProfile.social.tiktok",
    errorKey: "editProfile.validation.tiktokInvalid",
    placeholder: "https://tiktok.com/@username",
    hosts: ["tiktok.com"],
  },
  {
    key: "x",
    labelKey: "editProfile.social.x",
    errorKey: "editProfile.validation.xInvalid",
    placeholder: "https://x.com/username",
    hosts: ["x.com", "twitter.com"],
  },
  {
    key: "youtube",
    labelKey: "editProfile.social.youtube",
    errorKey: "editProfile.validation.youtubeInvalid",
    placeholder: "https://youtube.com/@channel",
    hosts: ["youtube.com", "youtu.be"],
  },
  {
    key: "facebook",
    labelKey: "editProfile.social.facebook",
    errorKey: "editProfile.validation.facebookInvalid",
    placeholder: "https://facebook.com/username",
    hosts: ["facebook.com", "fb.com"],
  },
  {
    key: "linkedin",
    labelKey: "editProfile.social.linkedin",
    errorKey: "editProfile.validation.linkedinInvalid",
    placeholder: "https://linkedin.com/in/username",
    hosts: ["linkedin.com"],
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
