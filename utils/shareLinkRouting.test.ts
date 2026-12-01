import {
  buildOpenSharedPath,
  parseShareTargetParams,
  parseShareUrl,
} from '@/utils/shareLinkRouting';

describe('parseShareUrl', () => {
  it('parses every share URL the app builds', () => {
    const base = 'https://localnotesapp.com';
    expect(parseShareUrl(`${base}/list/abc?origin=share_link`)).toEqual({ kind: 'list', id: 'abc' });
    expect(parseShareUrl(`${base}/user/u1?origin=share_link`)).toEqual({ kind: 'profile', id: 'u1' });
    expect(parseShareUrl(`${base}/businesses/b1?origin=share_link`)).toEqual({
      kind: 'business',
      id: 'b1',
    });
    expect(parseShareUrl(`${base}/offers?id=n1&origin=share_link`)).toEqual({
      kind: 'offer',
      id: 'n1',
    });
    expect(parseShareUrl(`${base}/explore?pick_id=p1&origin=share_link`)).toEqual({
      kind: 'pick',
      id: 'p1',
    });
    expect(parseShareUrl(`${base}/smart-pick/s1`)).toEqual({ kind: 'smart-pick', id: 's1' });
  });

  it('accepts www, trailing slashes and the custom scheme', () => {
    expect(parseShareUrl('https://www.localnotesapp.com/list/abc/')).toEqual({
      kind: 'list',
      id: 'abc',
    });
    expect(parseShareUrl('localnotes://list/abc')).toEqual({ kind: 'list', id: 'abc' });
  });

  it('parses the custom scheme and bare paths used by the web hand-off', () => {
    expect(parseShareUrl('localnotes://explore?pick_id=p1&origin=share_link')).toEqual({
      kind: 'pick',
      id: 'p1',
    });
    expect(parseShareUrl('localnotes://offers?id=n1')).toEqual({ kind: 'offer', id: 'n1' });
    expect(parseShareUrl('/list/abc')).toEqual({ kind: 'list', id: 'abc' });
    expect(parseShareUrl('/explore?pick_id=p1')).toEqual({ kind: 'pick', id: 'p1' });
    expect(parseShareUrl('explore?pick_id=p1&origin=share_link')).toEqual({
      kind: 'pick',
      id: 'p1',
    });
    expect(parseShareUrl('list/abc')).toEqual({ kind: 'list', id: 'abc' });
    expect(parseShareUrl('localnotes:///list/abc')).toEqual({ kind: 'list', id: 'abc' });
    expect(parseShareUrl('/home/offers')).toBeNull();
  });

  it('returns null for unknown hosts, paths, and missing ids', () => {
    expect(parseShareUrl('https://evil.com/list/abc')).toBeNull();
    expect(parseShareUrl('https://localnotesapp.com/list')).toBeNull();
    expect(parseShareUrl('https://localnotesapp.com/offers')).toBeNull();
    expect(parseShareUrl('https://localnotesapp.com/explore')).toBeNull();
    expect(parseShareUrl('https://localnotesapp.com/privacy')).toBeNull();
    expect(parseShareUrl('localnotes://push-react?listId=1')).toBeNull();
    expect(parseShareUrl('not a url')).toBeNull();
    expect(parseShareUrl(null)).toBeNull();
  });
});

describe('open-shared params', () => {
  it('round-trips a target', () => {
    const path = buildOpenSharedPath({ kind: 'pick', id: 'p 1' });
    expect(path).toBe('/open-shared?kind=pick&id=p%201');
    expect(parseShareTargetParams('pick', 'p 1')).toEqual({ kind: 'pick', id: 'p 1' });
  });

  it('rejects unknown kinds', () => {
    expect(parseShareTargetParams('nope', '1')).toBeNull();
    expect(parseShareTargetParams('list', undefined)).toBeNull();
  });
});
