import { parseIsoDateNoon } from './dateIso';

describe('parseIsoDateNoon', () => {
  it('returns local noon of the given day', () => {
    const d = parseIsoDateNoon('2026-12-01');
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(11);
    expect(d?.getDate()).toBe(1);
    expect(d?.getHours()).toBe(12);
  });

  it('returns undefined for empty or invalid input', () => {
    expect(parseIsoDateNoon('')).toBeUndefined();
    expect(parseIsoDateNoon('nope')).toBeUndefined();
  });
});
