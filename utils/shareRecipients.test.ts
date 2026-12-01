import { orderShareRecipients } from './shareRecipients';

const user = (id: string, is_followed?: boolean) => ({
  id,
  name: id,
  is_followed,
});

describe('orderShareRecipients', () => {
  it('orders mutuals, I-follow-only, followers-only, then others', () => {
    const result = orderShareRecipients({
      meId: 'me',
      followers: [user('f-only', false), user('mutual', true)],
      following: [user('i-follow', true), user('mutual', true)],
      others: [user('other')],
    });
    expect(result.map((u) => u.id)).toEqual([
      'mutual',
      'i-follow',
      'f-only',
      'other',
    ]);
  });

  it('detects mutuals from the following set when is_followed is missing', () => {
    const result = orderShareRecipients({
      meId: 'me',
      followers: [user('a'), user('b')],
      following: [user('b')],
      others: [],
    });
    expect(result.map((u) => u.id)).toEqual(['b', 'a']);
  });

  it('dedupes, excludes self, and caps at the limit', () => {
    const others = Array.from({ length: 30 }, (_, i) => user(`o${i}`));
    const result = orderShareRecipients({
      meId: 'me',
      followers: [user('me', true)],
      following: [user('o0', true)],
      others,
    });
    expect(result).toHaveLength(15);
    expect(result.some((u) => u.id === 'me')).toBe(false);
    expect(new Set(result.map((u) => u.id)).size).toBe(15);
    expect(result[0].id).toBe('o0');
  });
});
