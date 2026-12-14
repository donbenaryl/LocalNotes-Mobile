import { buildHandoffUrl, resolveWebUrl } from './webHandoff';

const BASE = 'https://localnotesapp.com';

describe('buildHandoffUrl', () => {
  it('puts the code and next path in the fragment, encoded', () => {
    const url = buildHandoffUrl(BASE, 'abc-_123', '/business/insights?branch=3&x=1');
    expect(url).toBe(
      `${BASE}/auth/handoff#code=abc-_123&next=${encodeURIComponent('/business/insights?branch=3&x=1')}`,
    );
    expect(url.split('#')[0]).not.toContain('code=');
    expect(url.split('?')).toHaveLength(1);
  });
});

describe('resolveWebUrl', () => {
  it('returns the handoff url when a code is minted', async () => {
    const mint = jest.fn().mockResolvedValue('CODE');
    const url = await resolveWebUrl(BASE, '/business/spotlight', mint);
    expect(mint).toHaveBeenCalledWith('/business/spotlight');
    expect(url).toBe(buildHandoffUrl(BASE, 'CODE', '/business/spotlight'));
  });

  it('falls back to the plain url without a mint function (signed out)', async () => {
    expect(await resolveWebUrl(BASE, '/business/insights', null)).toBe(`${BASE}/business/insights`);
  });

  it('falls back when mint returns null', async () => {
    const mint = jest.fn().mockResolvedValue(null);
    expect(await resolveWebUrl(BASE, '/business/insights', mint)).toBe(`${BASE}/business/insights`);
  });

  it('falls back when mint rejects', async () => {
    const mint = jest.fn().mockRejectedValue(new Error('network'));
    expect(await resolveWebUrl(BASE, '/business/insights', mint)).toBe(`${BASE}/business/insights`);
  });

  it('falls back when mint is slower than the timeout', async () => {
    jest.useFakeTimers();
    try {
      const mint = jest.fn(() => new Promise<string>(() => undefined));
      const pending = resolveWebUrl(BASE, '/business/insights', mint, 3000);
      await jest.advanceTimersByTimeAsync(3000);
      expect(await pending).toBe(`${BASE}/business/insights`);
    } finally {
      jest.useRealTimers();
    }
  });
});
