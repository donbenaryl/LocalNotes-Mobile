import en from '../locales/en';
import {
  buildSocialUrl,
  describeSocialInputError,
  getSocialInputError,
  SOCIAL_NETWORKS,
  extractSocialUsername,
  isSocialInputDirty,
  isValidSocialUsername,
  resolveSocialUrlToSave,
  socialInputToUrl,
  socialUrlToInput,
  formatSocialInputForDisplay,
  validateSocialInput,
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

describe('extractSocialUsername', () => {
  it.each([
    ['instagram', 'zaid'],
    ['instagram', '@zaid'],
    ['instagram', '  @zaid  '],
    ['instagram', '@@zaid'],
    ['instagram', 'instagram.com/zaid/'],
    ['instagram', 'https://www.instagram.com/zaid?igsh=abc'],
    ['instagram', 'https://www.instagram.com/@zaid/#top'],
    ['tiktok', 'tiktok.com/@zaid'],
    ['tiktok', '@zaid'],
    ['youtube', 'https://youtube.com/@zaid'],
    ['youtube', 'https://m.youtube.com/@zaid?si=1'],
    ['x', 'https://x.com/zaid'],
    ['x', 'https://twitter.com/zaid'],
  ] as const)('%s: %p -> zaid', (network, input) => {
    expect(extractSocialUsername(network, input)).toBe('zaid');
  });

  it('strips whitespace inside a typed username', () => {
    expect(extractSocialUsername('instagram', 'za id')).toBe('zaid');
  });

  it('keeps a wrong-host URL so validation rejects it', () => {
    expect(extractSocialUsername('instagram', 'https://tiktok.com/@zaid')).toBe(
      'https://tiktok.com/@zaid',
    );
    expect(validateSocialInput('instagram', 'https://evil.com/zaid')).toBe(false);
    expect(validateSocialInput('instagram', 'https://instagram.com.evil.com/zaid')).toBe(false);
  });

  it('keeps content and channel links as full links, never as a username', () => {
    for (const [n, link] of [
      ['instagram', 'https://instagram.com/p/abc'],
      ['instagram', 'https://instagram.com/reel/abc'],
      ['youtube', 'https://youtube.com/channel/UC123'],
    ] as const) {
      expect(extractSocialUsername(n, link)).toBe(link);
      expect(socialInputToUrl(n, link)).toBe(link);
    }
    expect(extractSocialUsername('instagram', 'https://instagram.com/')).toBe(
      'https://instagram.com/',
    );
    expect(validateSocialInput('instagram', 'https://instagram.com/')).toBe(false);
  });

  it('collapses plain facebook/linkedin profile links and typed usernames', () => {
    expect(extractSocialUsername('facebook', ' facebook.com/zaid.x/ ')).toBe('zaid.x');
    expect(extractSocialUsername('facebook', 'https://m.facebook.com/zaid?ref=1')).toBe('zaid');
    expect(extractSocialUsername('facebook', '@zaid')).toBe('zaid');
    expect(extractSocialUsername('linkedin', 'https://www.linkedin.com/in/zaid/')).toBe('zaid');
    expect(extractSocialUsername('linkedin', '@zaid')).toBe('zaid');
  });

  it('keeps non-profile facebook/linkedin links as typed', () => {
    const company = 'https://linkedin.com/company/acme';
    const fbId = 'https://facebook.com/profile.php?id=123';
    expect(extractSocialUsername('linkedin', company)).toBe(company);
    expect(extractSocialUsername('facebook', fbId)).toBe(fbId);
    expect(extractSocialUsername('facebook', 'facebook.com/zaid/photos')).toBe('facebook.com/zaid/photos');
    expect(extractSocialUsername('facebook', 'facebook.com')).toBe('facebook.com');
  });
});

describe('isValidSocialUsername', () => {
  it('applies per-network rules', () => {
    expect(isValidSocialUsername('instagram', 'za.id_1')).toBe(true);
    expect(isValidSocialUsername('instagram', 'a'.repeat(30))).toBe(true);
    expect(isValidSocialUsername('instagram', 'a'.repeat(31))).toBe(false);
    expect(isValidSocialUsername('instagram', 'za id')).toBe(false);
    expect(isValidSocialUsername('instagram', 'za!d')).toBe(false);
    expect(isValidSocialUsername('instagram', '')).toBe(false);
    expect(isValidSocialUsername('x', 'a'.repeat(16))).toBe(false);
    expect(isValidSocialUsername('x', 'a.b')).toBe(false);
    expect(isValidSocialUsername('tiktok', 'a'.repeat(25))).toBe(false);
    expect(isValidSocialUsername('youtube', 'ab')).toBe(false);
    expect(isValidSocialUsername('youtube', 'a-b')).toBe(true);
    expect(isValidSocialUsername('facebook', 'abc')).toBe(false);
    expect(isValidSocialUsername('facebook', 'zaid.x')).toBe(true);
    expect(isValidSocialUsername('linkedin', 'za-id')).toBe(true);
    expect(isValidSocialUsername('linkedin', 'ab')).toBe(false);
  });
});

describe('validateSocialInput', () => {
  it('accepts empty, usernames and pasted URLs; rejects bad input', () => {
    expect(validateSocialInput('instagram', '')).toBe(true);
    expect(validateSocialInput('instagram', '@zaid')).toBe(true);
    expect(validateSocialInput('instagram', 'https://instagram.com/zaid/')).toBe(true);
    expect(validateSocialInput('instagram', 'bad!name')).toBe(false);
    expect(validateSocialInput('instagram', 'https://tiktok.com/@zaid')).toBe(false);
  });

  it('accepts a username or a full link for facebook and linkedin', () => {
    expect(validateSocialInput('facebook', 'zaidx')).toBe(true);
    expect(validateSocialInput('facebook', '@zaidx')).toBe(true);
    expect(validateSocialInput('facebook', 'https://facebook.com/profile.php?id=123')).toBe(true);
    expect(validateSocialInput('linkedin', 'https://linkedin.com/company/acme')).toBe(true);
    expect(validateSocialInput('linkedin', 'zaid')).toBe(true);
  });

  it('rejects bad facebook/linkedin input', () => {
    expect(validateSocialInput('facebook', 'abc')).toBe(false);
    expect(validateSocialInput('facebook', 'bad name!')).toBe(false);
    expect(validateSocialInput('facebook', 'https://evil.com/zaid')).toBe(false);
    expect(validateSocialInput('facebook', 'https://facebook.com.evil.com/zaid')).toBe(false);
    expect(validateSocialInput('facebook', 'facebook.com')).toBe(false);
    expect(validateSocialInput('linkedin', 'https://facebook.com/zaid')).toBe(false);
  });
});

describe('socialInputToUrl / buildSocialUrl', () => {
  it('builds canonical URLs that pass URL validation', () => {
    expect(socialInputToUrl('instagram', '@zaid')).toBe('https://instagram.com/zaid');
    expect(socialInputToUrl('instagram', 'https://www.instagram.com/zaid?igsh=1')).toBe(
      'https://instagram.com/zaid',
    );
    expect(socialInputToUrl('tiktok', 'zaid')).toBe('https://tiktok.com/@zaid');
    expect(socialInputToUrl('x', 'zaid')).toBe('https://x.com/zaid');
    expect(socialInputToUrl('youtube', 'zaid')).toBe('https://youtube.com/@zaid');
    for (const n of ['instagram', 'tiktok', 'x', 'youtube'] as const) {
      expect(isValidSocialUrl(n, buildSocialUrl(n, 'zaid'))).toBe(true);
    }
  });

  it('builds facebook/linkedin URLs from usernames and keeps full links', () => {
    expect(socialInputToUrl('facebook', 'zaid')).toBe('https://facebook.com/zaid');
    expect(socialInputToUrl('facebook', 'm.facebook.com/zaid?ref=1')).toBe('https://facebook.com/zaid');
    expect(socialInputToUrl('linkedin', '@zaid')).toBe('https://linkedin.com/in/zaid');
    expect(socialInputToUrl('linkedin', 'https://www.linkedin.com/in/zaid/')).toBe('https://linkedin.com/in/zaid');
    expect(socialInputToUrl('linkedin', 'linkedin.com/company/acme')).toBe('https://linkedin.com/company/acme');
    expect(socialInputToUrl('facebook', 'http://facebook.com/profile.php?id=1')).toBe(
      'https://facebook.com/profile.php?id=1',
    );
    expect(socialInputToUrl('instagram', '  ')).toBe('');
  });
});

describe('socialUrlToInput', () => {
  it('shows plain profile links as usernames and other links in full', () => {
    expect(socialUrlToInput('instagram', 'https://www.instagram.com/zaid/')).toBe('zaid');
    expect(socialUrlToInput('tiktok', 'https://tiktok.com/@zaid')).toBe('zaid');
    expect(socialUrlToInput('facebook', 'https://facebook.com/zaid.x')).toBe('zaid.x');
    expect(socialUrlToInput('linkedin', 'https://www.linkedin.com/in/zaid/')).toBe('zaid');
    expect(socialUrlToInput('linkedin', 'https://linkedin.com/company/acme')).toBe(
      'https://linkedin.com/company/acme',
    );
    expect(socialUrlToInput('x', null)).toBe('');
  });
});

describe('resolveSocialUrlToSave / isSocialInputDirty', () => {
  it('keeps the saved URL when the field is untouched, whatever its shape', () => {
    const saved = 'https://youtube.com/channel/UC123';
    expect(resolveSocialUrlToSave('youtube', saved, saved)).toBe(saved);
    expect(isSocialInputDirty('youtube', saved, saved)).toBe(false);
    const legacy = 'https://www.instagram.com/zaid/';
    expect(resolveSocialUrlToSave('instagram', legacy, legacy)).toBe(legacy);
    expect(resolveSocialUrlToSave('instagram', 'zaid', legacy)).toBe(legacy);
    expect(isSocialInputDirty('instagram', 'zaid', legacy)).toBe(false);
    expect(isSocialInputDirty('instagram', '@zaid', 'https://instagram.com/zaid')).toBe(false);
  });

  it('round-trips full facebook/linkedin links without marking them dirty', () => {
    const company = 'https://linkedin.com/company/acme';
    expect(isSocialInputDirty('linkedin', socialUrlToInput('linkedin', company), company)).toBe(false);
    expect(resolveSocialUrlToSave('linkedin', company, company)).toBe(company);
  });

  it('builds a new URL when changed or cleared', () => {
    const saved = 'https://instagram.com/zaid';
    expect(resolveSocialUrlToSave('instagram', 'other', saved)).toBe('https://instagram.com/other');
    expect(resolveSocialUrlToSave('instagram', '', saved)).toBe('');
    expect(isSocialInputDirty('instagram', 'other', saved)).toBe(true);
  });
});

describe('formatSocialInputForDisplay', () => {
  it('prefixes usernames with @ and leaves links and empty alone', () => {
    expect(formatSocialInputForDisplay('instagram', 'zaid')).toBe('@zaid');
    expect(formatSocialInputForDisplay('instagram', '')).toBe('');
    expect(formatSocialInputForDisplay('linkedin', 'https://linkedin.com/company/acme')).toBe(
      'https://linkedin.com/company/acme',
    );
    expect(formatSocialInputForDisplay('instagram', 'https://evil.com/x')).toBe(
      'https://evil.com/x',
    );
  });

  it('round-trips: pasted link -> shown as @username -> full URL saved', () => {
    for (const pasted of [
      'https://instagram.com/zaid',
      'https://www.instagram.com/zaid?igsh=abc',
      'instagram.com/zaid/',
      '@zaid',
    ]) {
      const value = extractSocialUsername('instagram', pasted);
      expect(formatSocialInputForDisplay('instagram', value)).toBe('@zaid');
      expect(socialInputToUrl('instagram', value)).toBe('https://instagram.com/zaid');
    }
  });
});

describe('getSocialInputError', () => {
  const K = 'editProfile.validation.social.';

  it('returns null for empty and valid input', () => {
    expect(getSocialInputError('instagram', '')).toBeNull();
    expect(getSocialInputError('instagram', '  ')).toBeNull();
    expect(getSocialInputError('instagram', '@zaid')).toBeNull();
    expect(getSocialInputError('linkedin', 'https://linkedin.com/company/acme')).toBeNull();
  });

  it('explains a link from another site', () => {
    expect(getSocialInputError('instagram', 'https://tiktok.com/@zaid')).toEqual({
      key: K + 'wrongHost',
      params: { host: 'instagram.com' },
    });
    expect(getSocialInputError('facebook', 'https://facebook.com.evil.com/zaid')?.key).toBe(
      K + 'wrongHost',
    );
  });

  it('explains a link with no profile in it', () => {
    expect(getSocialInputError('instagram', 'https://instagram.com/')).toEqual({
      key: K + 'noProfile',
      params: { host: 'instagram.com' },
    });
    expect(getSocialInputError('facebook', 'facebook.com')?.key).toBe(K + 'noProfile');
  });

  it('lists the characters that are not allowed, once each', () => {
    expect(getSocialInputError('instagram', 'za!d!#')).toEqual({
      key: K + 'invalidChars',
      params: { chars: '! #' },
    });
    expect(getSocialInputError('x', 'za.id')?.params).toEqual({ chars: '.' });
  });

  it('explains length problems with the limit and the count', () => {
    expect(getSocialInputError('facebook', 'abc')).toEqual({
      key: K + 'tooShort',
      params: { min: 5 },
    });
    expect(getSocialInputError('instagram', 'a'.repeat(34))).toEqual({
      key: K + 'tooLong',
      params: { max: 30, length: 34 },
    });
    expect(getSocialInputError('x', 'a'.repeat(16))?.key).toBe(K + 'tooLong');
    expect(getSocialInputError('youtube', 'ab')?.key).toBe(K + 'tooShort');
  });

  it('agrees with validateSocialInput', () => {
    for (const raw of ['', 'zaid', '@zaid', 'bad!', 'https://evil.com/a', 'instagram.com/']) {
      expect(validateSocialInput('instagram', raw)).toBe(
        getSocialInputError('instagram', raw) === null,
      );
    }
  });
});

describe('error message locale keys', () => {
  function get(path: string): unknown {
    return path
      .split('.')
      .reduce<unknown>((acc, k) => (acc as Record<string, unknown> | undefined)?.[k], en);
  }

  it('every reason has a message and every network has an allowed-characters phrase', () => {
    for (const reason of ['wrongHost', 'noProfile', 'tooShort', 'tooLong', 'invalidChars']) {
      expect(typeof get(`editProfile.validation.social.${reason}`)).toBe('string');
    }
    for (const n of SOCIAL_NETWORKS) {
      expect(typeof get(n.labelKey)).toBe('string');
      expect(typeof get(n.username!.allowedKey)).toBe('string');
    }
  });

  it('builds readable messages with every placeholder filled', () => {
    const t = (key: string, o: Record<string, unknown> = {}) =>
      (get(key) as string).replace(/{{(\w+)}}/g, (_, k) =>
        k in o ? String(o[k]) : `MISSING:${k}`,
      );
    const cases: [Parameters<typeof describeSocialInputError>[1], string][] = [
      ['instagram', 'https://tiktok.com/@zaid'],
      ['instagram', 'instagram.com/'],
      ['facebook', 'abc'],
      ['instagram', 'a'.repeat(34)],
      ['instagram', 'za!d'],
    ];
    for (const [network, raw] of cases) {
      const msg = describeSocialInputError(t, network, raw);
      expect(msg).toBeTruthy();
      expect(msg).not.toContain('MISSING');
      expect(msg).not.toContain('{{');
    }
    expect(describeSocialInputError(t, 'instagram', 'za!d')).toBe(
      'Instagram usernames can only use letters, numbers, periods and underscores. Remove: !',
    );
  });
});
