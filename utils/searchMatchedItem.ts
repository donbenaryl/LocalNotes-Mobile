/** Moves the pick that matched a search to the front, keeping the rest in order. */
export function moveMatchedFirst<T extends { id: string | number }>(
  items: T[],
  matchedItemId?: string | null,
): T[] {
  if (!matchedItemId) return items;
  const index = items.findIndex(
    (item) => String(item.id) === String(matchedItemId),
  );
  if (index <= 0) return items;
  return [items[index], ...items.slice(0, index), ...items.slice(index + 1)];
}
