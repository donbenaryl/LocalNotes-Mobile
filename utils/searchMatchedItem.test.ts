import { moveMatchedFirst } from './searchMatchedItem';

describe('moveMatchedFirst', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('returns the same order when nothing matched', () => {
    expect(moveMatchedFirst(items)).toBe(items);
    expect(moveMatchedFirst(items, null)).toBe(items);
    expect(moveMatchedFirst(items, 'zzz')).toBe(items);
  });

  it('keeps order when the match is already first', () => {
    expect(moveMatchedFirst(items, 'a')).toBe(items);
  });

  it('moves the match to the front and preserves the rest', () => {
    expect(moveMatchedFirst(items, 'c').map((i) => i.id)).toEqual(['c', 'a', 'b']);
    expect(moveMatchedFirst(items, 'b').map((i) => i.id)).toEqual(['b', 'a', 'c']);
  });
});
