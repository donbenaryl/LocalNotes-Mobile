import { MOST_PICKED_VIBES, VIBE_OPTIONS } from "@/constants/vibes";
import type { PopularVibesDAO } from "@/http/list-api/types";

export interface VibeOptions {
  mostPicked: string[];
  moreVibes: string[];
}

export const FALLBACK_VIBE_OPTIONS: VibeOptions = {
  mostPicked: MOST_PICKED_VIBES,
  moreVibes: VIBE_OPTIONS,
};

function uniqueNames(names: string[], seen: Set<string>): string[] {
  const out: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/** Maps the API payload to chip lists; falls back to the built-in vibes when it has none. */
export function toVibeOptions(data: PopularVibesDAO | null | undefined): VibeOptions {
  const seen = new Set<string>();
  const mostPicked = uniqueNames((data?.most_picked ?? []).map((v) => v.name), seen);
  const moreVibes = uniqueNames((data?.more ?? []).map((v) => v.name), seen);
  if (mostPicked.length === 0 && moreVibes.length === 0) return FALLBACK_VIBE_OPTIONS;
  return { mostPicked, moreVibes };
}

/** Adds selected vibes missing from both lists to "More Vibes" so they can be deselected. */
export function withSelectedVibes(options: VibeOptions, selected: string[]): VibeOptions {
  const known = new Set(
    [...options.mostPicked, ...options.moreVibes].map((v) => v.toLowerCase()),
  );
  const extra = selected.filter((v) => !known.has(v.toLowerCase()));
  if (extra.length === 0) return options;
  return { mostPicked: options.mostPicked, moreVibes: [...extra, ...options.moreVibes] };
}
