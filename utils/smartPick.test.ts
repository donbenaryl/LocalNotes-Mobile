import { mapSmartPickResultToListItemPublic, resolveMatchPercent } from '@/utils/smartPick';
import type { ConversationResult } from '@/http/smart-pick-api/types';

jest.mock('react-native', () => ({ Linking: { openURL: jest.fn() }, Platform: { select: jest.fn() } }));

const base: ConversationResult = {
  id: 'r1',
  description: 'Great fit',
  ranking: 1,
  match_percentage: 90,
  match_summary: null,
  pick: null,
};

describe('mapSmartPickResultToListItemPublic', () => {
  it('returns null without a pick', () => {
    expect(mapSmartPickResultToListItemPublic(base)).toBeNull();
  });

  it('maps an unverified-business pick without a user', () => {
    const result = mapSmartPickResultToListItemPublic({
      ...base,
      pick: {
        id: 'p1',
        description: null,
        tags: [{ id: 't1', name: 'cozy' }],
        images: [{ id: 'i1', url: 'u' }],
        location: null,
        business: null,
        unverified_business: { name: 'Cafe X' },
        user: null,
      },
    });
    expect(result).toMatchObject({
      id: 'p1',
      business_name: 'Cafe X',
      business_id: null,
      description: 'Great fit',
      categories: [],
      is_owner: false,
      owner: { id: '', profile_image: null },
    });
    expect(result?.tags).toHaveLength(1);
    expect(result?.images).toHaveLength(1);
  });

  it('maps business, category and owner', () => {
    const result = mapSmartPickResultToListItemPublic({
      ...base,
      pick: {
        id: 'p2',
        description: 'Nice',
        tags: [],
        images: [],
        location: null,
        business: { id: 'b1', name: 'Bar Y', business_type: 'Bar' } as never,
        unverified_business: null,
        user: {
          id: 'u1',
          name: 'Ann',
          username: 'ann',
          profile_image_url: 'img',
          personality_name: 'Explorer',
          personality_color: { red: 1 },
          personality_tags: null,
          personality_description: null,
        },
      },
    });
    expect(result).toMatchObject({
      business_name: 'Bar Y',
      business_id: 'b1',
      description: 'Nice',
      categories: ['Bar'],
      owner: { id: 'u1', profile_image: 'img', personality_name: 'Explorer' },
    });
  });
});

describe('resolveMatchPercent', () => {
  it('uses match_percentage when present', () => {
    expect(resolveMatchPercent(base)).toBe(90);
  });

  it('falls back to match_summary.final_percentage', () => {
    expect(
      resolveMatchPercent({
        ...base,
        match_percentage: null,
        match_summary: { components: [], fatigue_multiplier: 1, final_percentage: 72.5 },
      }),
    ).toBe(72.5);
  });

  it('returns null when neither is available', () => {
    expect(resolveMatchPercent({ ...base, match_percentage: null })).toBeNull();
  });
});
