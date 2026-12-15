export const MAX_TAG_LENGTH = 24;

interface CategoryWithVibes {
  vibes?: string[];
}

/** Unique suggested vibes across the selected categories (case-insensitive, first-seen order). */
export function getSuggestedVibes(
  categories: CategoryWithVibes[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const category of categories) {
    for (const vibe of category.vibes ?? []) {
      const trimmed = vibe.trim();
      const key = trimmed.toLowerCase();
      if (!trimmed || seen.has(key)) continue;
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function hasVibeTag(tags: string[], vibe: string): boolean {
  const key = vibe.trim().toLowerCase();
  return tags.some((tag) => tag.trim().toLowerCase() === key);
}

/** Adds the vibe as a tag, or removes it if already present (case-insensitive). */
export function toggleVibeTag(tags: string[], vibe: string): string[] {
  const trimmed = vibe.trim();
  if (!trimmed) return tags;
  if (hasVibeTag(tags, trimmed)) {
    const key = trimmed.toLowerCase();
    return tags.filter((tag) => tag.trim().toLowerCase() !== key);
  }
  if (trimmed.length > MAX_TAG_LENGTH) return tags;
  return [...tags, trimmed];
}
