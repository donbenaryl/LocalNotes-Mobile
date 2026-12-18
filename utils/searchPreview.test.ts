import {
  SEARCH_ALL_PREVIEW_LIMIT,
  getPreviewItems,
  shouldShowSeeAll,
} from './searchPreview';

describe('searchPreview', () => {
  it('limits previews to 3', () => {
    expect(SEARCH_ALL_PREVIEW_LIMIT).toBe(3);
  });

  it('returns items unchanged up to the limit', () => {
    expect(getPreviewItems([])).toEqual([]);
    expect(getPreviewItems([1, 2])).toEqual([1, 2]);
    expect(getPreviewItems([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it('truncates beyond the limit', () => {
    expect(getPreviewItems([1, 2, 3, 4, 5])).toEqual([1, 2, 3]);
  });

  it('shows "See all" only when total exceeds the limit', () => {
    expect(shouldShowSeeAll(0)).toBe(false);
    expect(shouldShowSeeAll(3)).toBe(false);
    expect(shouldShowSeeAll(4)).toBe(true);
  });
});
