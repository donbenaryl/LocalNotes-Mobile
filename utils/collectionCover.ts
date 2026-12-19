export const COLLECTION_COVER_SLOTS = 4;

/** Drops missing (null/undefined/empty) entries so existing images come first, in order. */
export function compactCoverImages(
  images: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  return (images ?? []).filter((url): url is string => Boolean(url));
}

/** True when at least one real image exists. */
export function hasCoverImage(
  images: readonly (string | null | undefined)[] | null | undefined,
): boolean {
  return compactCoverImages(images).length > 0;
}

/** True when the cover is a single full tile: exactly one real image. */
export function isSingleCover(
  images: readonly (string | null | undefined)[] | null | undefined,
): boolean {
  return compactCoverImages(images).length === 1;
}

/**
 * Normalizes `cover_images` to exactly 4 mosaic slots: images that exist fill the first
 * slots (in order), the remaining slots are `null` (rendered with NoImage). Empty-string
 * urls count as missing.
 */
export function toCoverSlots(
  images: readonly (string | null | undefined)[] | null | undefined,
): (string | null)[] {
  const slots: (string | null)[] = compactCoverImages(images).slice(
    0,
    COLLECTION_COVER_SLOTS,
  );
  while (slots.length < COLLECTION_COVER_SLOTS) slots.push(null);
  return slots;
}

/** The first 2 cover images for the side-by-side layout; gaps are `null`. */
export function toSplitSlots(
  images: readonly (string | null | undefined)[] | null | undefined,
): (string | null)[] {
  return toCoverSlots(images).slice(0, 2);
}

/** Up to 2 real images for the side-by-side layout (no padding). */
export function toSplitImages(
  images: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  return compactCoverImages(images).slice(0, 2);
}

/** Save-sheet thumbnail images: 4 -> mosaic, 2-3 -> 2 side by side, 1 -> single, 0 -> none. */
export function toSheetCoverImages(
  images: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  const list = compactCoverImages(images);
  if (list.length >= COLLECTION_COVER_SLOTS) return list.slice(0, COLLECTION_COVER_SLOTS);
  return list.slice(0, list.length >= 2 ? 2 : list.length);
}

/** The newest member image (the backend lists covers newest first), or null when none. */
export function latestCoverImage(
  images: readonly (string | null | undefined)[] | null | undefined,
): string | null {
  return compactCoverImages(images)[0] ?? null;
}
