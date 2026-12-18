export const SEARCH_ALL_PREVIEW_LIMIT = 3;

export function getPreviewItems<T>(items: readonly T[]): T[] {
  return items.slice(0, SEARCH_ALL_PREVIEW_LIMIT);
}

export function shouldShowSeeAll(totalCount: number): boolean {
  return totalCount > SEARCH_ALL_PREVIEW_LIMIT;
}
