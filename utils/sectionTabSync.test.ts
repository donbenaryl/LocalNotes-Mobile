import { pathnameMatchesTabId } from './sectionTabSync';

describe('pathnameMatchesTabId (search tabs)', () => {
  it('maps the collections tab and keeps it out of "all"', () => {
    const path = '/search/collections';
    expect(pathnameMatchesTabId(path, 'collections')).toBe(true);
    expect(pathnameMatchesTabId(path, 'all')).toBe(false);
    expect(pathnameMatchesTabId(path, 'lists')).toBe(false);
  });

  it('maps the businesses tab and keeps it out of "all"', () => {
    const path = '/search/businesses';
    expect(pathnameMatchesTabId(path, 'businesses')).toBe(true);
    expect(pathnameMatchesTabId(path, 'all')).toBe(false);
  });

  it('does not treat lists as collections', () => {
    expect(pathnameMatchesTabId('/search/lists', 'collections')).toBe(false);
    expect(pathnameMatchesTabId('/search/lists', 'lists')).toBe(true);
  });
});
