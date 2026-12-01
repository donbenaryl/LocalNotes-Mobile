import {
  getValidSocialLinks,
  isValidSocialUrl,
  normalizeSocialUrl,
  validateSocialUrl,
} from './socialLinks';

describe('normalizeSocialUrl', () => {
  it('adds https, upgrades http, trims', () => {
    expect(normalizeSocialUrl(' instagram.com/a ')).toBe('https://instagram.com/a');
    expect(normalizeSocialUrl('http://x.com/a')).toBe('https://x.com/a');
    expect(normalizeSocialUrl('')).toBe('');
  });
});

describe('isValidSocialUrl', () => {
  it('accepts each network host', () => {
    expect(isValidSocialUrl('instagram', 'https://www.instagram.com/a')).toBe(true);
    expect(isValidSocialUrl('tiktok', 'https://tiktok.com/@a')).toBe(true);
    expect(isValidSocialUrl('x', 'https://twitter.com/a')).toBe(true);
    expect(isValidSocialUrl('x', 'x.com/a')).toBe(true);
    expect(isValidSocialUrl('youtube', 'https://youtu.be/abc')).toBe(true);
    expect(isValidSocialUrl('facebook', 'https://m.facebook.com/a')).toBe(true);
  });

  it('rejects wrong or spoofed hosts and unsafe schemes', () => {
    expect(isValidSocialUrl('instagram', 'https://evil.com/instagram.com')).toBe(false);
    expect(isValidSocialUrl('instagram', 'https://instagram.com.evil.com/a')).toBe(false);
    expect(isValidSocialUrl('instagram', 'https://instagram.com@evil.com/a')).toBe(false);
    expect(isValidSocialUrl('instagram', 'javascript:alert(1)')).toBe(false);
    expect(isValidSocialUrl('tiktok', 'https://instagram.com/a')).toBe(false);
    expect(isValidSocialUrl('x', 'not a url')).toBe(false);
  });
});

describe('validateSocialUrl', () => {
  it('treats empty as valid', () => {
    expect(validateSocialUrl('x', '  ')).toBe(true);
    expect(validateSocialUrl('x', 'https://evil.com')).toBe(false);
  });
});

describe('getValidSocialLinks', () => {
  it('returns valid links in display order and skips invalid', () => {
    const links = getValidSocialLinks({
      youtube: 'https://youtube.com/@c',
      instagram: 'instagram.com/a',
      x: 'https://evil.com/x',
      linkedin: 'https://linkedin.com/in/a',
      facebook: null,
    });
    expect(links).toEqual([
      { network: 'instagram', url: 'https://instagram.com/a' },
      { network: 'youtube', url: 'https://youtube.com/@c' },
      { network: 'linkedin', url: 'https://linkedin.com/in/a' },
    ]);
  });
});
