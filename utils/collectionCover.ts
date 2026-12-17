export const COLLECTION_COVER_SLOTS = 4;

/**
 * Normalizes `cover_images` to exactly 4 mosaic slots: extra entries are dropped and gaps
 * are `null` (rendered with NoImage). Empty-string urls count as missing.
 */
export function toCoverSlots(
  images: readonly (string | null | undefined)[] | null | undefined,
): (string | null)[] {
  const slots: (string | null)[] = (images ?? [])
    .slice(0, COLLECTION_COVER_SLOTS)
    .map((url) => (url ? url : null));
  while (slots.length < COLLECTION_COVER_SLOTS) slots.push(null);
  return slots;
}
