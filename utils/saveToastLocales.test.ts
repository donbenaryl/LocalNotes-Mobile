import en from '@/locales/en';

describe('saveToasts locale keys', () => {
  it('defines every key used by save actions', () => {
    const keys = [
      'listSaved', 'listUnsaved', 'listSaveError', 'businessSaved', 'businessUnsaved',
      'pickFavorited', 'pickUnfavorited', 'homeAddressSaved', 'homeAddressError',
      'homeAddressMissing', 'settingSaved', 'settingError', 'commentPosted', 'commentError',
      'onboardingLocationError', 'branchAdded', 'branchRemoved', 'avatarUpdated', 'avatarError',
      'pickSaved', 'pickUpdated',
    ] as const;
    for (const key of keys) {
      expect(typeof en.saveToasts[key]).toBe('string');
      expect(en.saveToasts[key].length).toBeGreaterThan(0);
    }
  });
});

describe('collections error locale keys', () => {
  it('defines every fallback used by collection mutations', () => {
    for (const value of Object.values(en.collections.errors)) {
      expect(value.length).toBeGreaterThan(0);
    }
  });
});
