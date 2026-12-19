import {
  countActiveAdvancedFilters,
  peopleSortToApi,
} from './searchAdvancedFilters';

const base = {
  distanceMiles: null,
  selectedCategories: [] as string[],
  followingOnly: false,
  sort: 'best' as const,
};

describe('countActiveAdvancedFilters', () => {
  it('is zero by default', () => {
    expect(countActiveAdvancedFilters(base)).toBe(0);
  });

  it('counts vibes, match threshold and priorities now that they live in Filters', () => {
    expect(
      countActiveAdvancedFilters({
        ...base,
        selectedVibes: ['cozy', 'date night'],
        matchThreshold: 70,
        matchPriorities: { 1: 'left', 4: 'right' },
      }),
    ).toBe(5);
  });

  it('still counts the original advanced filters', () => {
    expect(
      countActiveAdvancedFilters({
        ...base,
        distanceMiles: 5,
        selectedCategories: ['a', 'b'],
        followingOnly: true,
        sort: 'newest',
      }),
    ).toBe(5);
  });
});

describe('peopleSortToApi', () => {
  it('falls back to best match for nearest', () => {
    expect(peopleSortToApi('nearest')).toEqual({ sortBy: 'match', sortOrder: 'desc' });
  });

  it('keeps newest and best', () => {
    expect(peopleSortToApi('newest')).toEqual({ sortBy: 'created_at', sortOrder: 'desc' });
    expect(peopleSortToApi('best')).toEqual({ sortBy: 'match', sortOrder: 'desc' });
  });
});
