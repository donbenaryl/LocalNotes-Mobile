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

/** Up to 4 real images for the grid-card layout (no padding). */
export function toSplitImages(
  images: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  return compactCoverImages(images).slice(0, COLLECTION_COVER_SLOTS);
}

export interface SplitTileRect {
  left: number;
  top: number;
  width: number;
  height: number;
  borderTopLeftRadius: number;
  borderTopRightRadius: number;
  borderBottomLeftRadius: number;
  borderBottomRightRadius: number;
}

/**
 * Pixel rects for the grid-card cover. 1 = full tile; 2 = side by side; 3 = left tile +
 * right column of 2; 4 = 2x2. Outer radius only on the cover's outer corners.
 */
export function splitTileLayout(
  count: number,
  width: number,
  aspect: number,
  gap: number,
  outerRadius: number,
  innerRadius: number,
): SplitTileRect[] {
  const height = width / aspect;
  const n = Math.min(Math.max(count, 0), COLLECTION_COVER_SLOTS);
  const colW = (width - gap) / 2;
  const rowH = (height - gap) / 2;
  const rect = (
    left: number,
    top: number,
    w: number,
    h: number,
  ): SplitTileRect => ({
    left,
    top,
    width: w,
    height: h,
    borderTopLeftRadius: left === 0 && top === 0 ? outerRadius : innerRadius,
    borderTopRightRadius:
      left + w >= width && top === 0 ? outerRadius : innerRadius,
    borderBottomLeftRadius:
      left === 0 && top + h >= height ? outerRadius : innerRadius,
    borderBottomRightRadius:
      left + w >= width && top + h >= height ? outerRadius : innerRadius,
  });
  const right = colW + gap;
  const bottom = rowH + gap;
  switch (n) {
    case 0:
      return [];
    case 1:
      return [rect(0, 0, width, height)];
    case 2:
      return [rect(0, 0, colW, height), rect(right, 0, colW, height)];
    case 3:
      return [
        rect(0, 0, colW, height),
        rect(right, 0, colW, rowH),
        rect(right, bottom, colW, rowH),
      ];
    default:
      return [
        rect(0, 0, colW, rowH),
        rect(right, 0, colW, rowH),
        rect(0, bottom, colW, rowH),
        rect(right, bottom, colW, rowH),
      ];
  }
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

/** First character of a collection title, uppercased, for the no-image cover; "" when blank. */
export function coverInitial(title: string | null | undefined): string {
  const first = Array.from((title ?? "").trim())[0];
  return first ? first.toUpperCase() : "";
}
