import {
  extractCollectionIdFromDeepLink,
  parseBusinessHomePage,
  parseBusinessHomeTab,
  resolveDeepLinkPath,
} from '@/utils/pushDeepLink';

describe('resolveDeepLinkPath', () => {
  it('carries a valid business-home tab and drops an unknown one', () => {
    expect(resolveDeepLinkPath('/business-home?page=profile&tab=alerts')).toBe(
      '/(app)/(stack)/business-home?page=profile&tab=alerts',
    );
    expect(resolveDeepLinkPath('/business-home?page=profile&tab=bogus')).toBe(
      '/(app)/(stack)/business-home?page=profile',
    );
  });
  it('opens Overview from the weekly brief push link', () => {
    expect(resolveDeepLinkPath('/business-home?page=overview')).toBe(
      '/(app)/(stack)/business-home?page=overview',
    );
  });
  it('returns null for malformed input', () => {
    expect(resolveDeepLinkPath('not-a-link')).toBeNull();
    expect(resolveDeepLinkPath('   ')).toBeNull();
    expect(resolveDeepLinkPath(null)).toBeNull();
  });
  it('carries the business-home page', () => {
    expect(resolveDeepLinkPath('/business-home?page=profile')).toBe(
      '/(app)/(stack)/business-home?page=profile',
    );
  });
  it('still resolves plain /business-home', () => {
    expect(resolveDeepLinkPath('/business-home')).toBe('/(app)/(stack)/business-home');
  });
  it('falls back to profile for an unknown page', () => {
    expect(resolveDeepLinkPath('/business-home?page=bogus')).toBe(
      '/(app)/(stack)/business-home?page=profile',
    );
  });
  it('routes collection links to the collection screen', () => {
    expect(resolveDeepLinkPath('/collections/c1')).toBe('/collections/c1?origin=notification');
    expect(resolveDeepLinkPath('/collections/c1?x=1')).toBe('/collections/c1?origin=notification');
    expect(resolveDeepLinkPath('/collections/')).toBeNull();
  });
  it('keeps the other deep links working', () => {
    expect(resolveDeepLinkPath('/home/offers')).toBe('/(app)/(tabs)/home/offers');
    expect(resolveDeepLinkPath('/home/spotlight')).toBe('/(app)/(tabs)/home/spotlight');
    expect(resolveDeepLinkPath('/notifications')).toBe('/(app)/(stack)/notifications');
    expect(resolveDeepLinkPath('/claim-business')).toBe('/(app)/(stack)/claim-business');
    expect(resolveDeepLinkPath('/profile/u1')).toBe('/profile/u1?origin=notification');
    expect(resolveDeepLinkPath('/business/b1')).toBe('/business/b1?origin=notification');
    expect(resolveDeepLinkPath('/lists/abc')).toBeNull();
    expect(resolveDeepLinkPath('/notes/n1')).toBeNull();
    expect(resolveDeepLinkPath('')).toBeNull();
    expect(resolveDeepLinkPath(undefined)).toBeNull();
  });
});

describe('parseBusinessHomeTab', () => {
  it('validates the param', () => {
    expect(parseBusinessHomeTab('alerts')).toBe('alerts');
    expect(parseBusinessHomeTab(['thankYou'])).toBe('thankYou');
    expect(parseBusinessHomeTab('x')).toBeUndefined();
    expect(parseBusinessHomeTab(undefined)).toBeUndefined();
  });
});

describe('parseBusinessHomePage', () => {
  it('validates the param', () => {
    expect(parseBusinessHomePage('overview')).toBe('overview');
    expect(parseBusinessHomePage(['campaign'])).toBe('campaign');
    expect(parseBusinessHomePage('x')).toBe('profile');
    expect(parseBusinessHomePage(undefined)).toBe('profile');
  });
});

describe('extractCollectionIdFromDeepLink', () => {
  it('reads the id and ignores query and trailing segments', () => {
    expect(extractCollectionIdFromDeepLink('/collections/c1')).toBe('c1');
    expect(extractCollectionIdFromDeepLink('/collections/c1?x=1')).toBe('c1');
    expect(extractCollectionIdFromDeepLink('/collections/c1/items')).toBe('c1');
  });
  it('returns null for other or empty links', () => {
    expect(extractCollectionIdFromDeepLink('/collections/')).toBeNull();
    expect(extractCollectionIdFromDeepLink('/lists/l1')).toBeNull();
    expect(extractCollectionIdFromDeepLink(null)).toBeNull();
  });
});
