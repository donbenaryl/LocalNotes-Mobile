import { formatTabBadge } from './tabBadge';

describe('formatTabBadge', () => {
  it('formats numbers', () => {
    expect(formatTabBadge(5)).toBe('5');
    expect(formatTabBadge(0)).toBe('0');
    expect(formatTabBadge(99)).toBe('99');
  });
  it('caps above 99', () => {
    expect(formatTabBadge(100)).toBe('99+');
  });
  it('passes strings through', () => {
    expect(formatTabBadge('12')).toBe('12');
  });
  it('returns null for empty values', () => {
    expect(formatTabBadge(null)).toBeNull();
    expect(formatTabBadge(undefined)).toBeNull();
    expect(formatTabBadge('')).toBeNull();
  });
});
