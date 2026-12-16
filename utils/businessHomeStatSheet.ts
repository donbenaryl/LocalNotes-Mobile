/** Which audience endpoint a Business Home stat tile opens. */
export type BusinessHomeStatKey = 'views' | 'saves' | 'redeemed' | 'lists';

export type BusinessHomeStatAudience = 'viewers' | 'savers' | 'redeemers' | 'lists';

const AUDIENCE: Record<BusinessHomeStatKey, BusinessHomeStatAudience> = {
  views: 'viewers',
  saves: 'savers',
  redeemed: 'redeemers',
  lists: 'lists',
};

/** Lists uses the mentions date filter (`stats/lists`). The others are people. */
export function businessHomeStatAudience(key: BusinessHomeStatKey): BusinessHomeStatAudience {
  return AUDIENCE[key];
}

export function isPeopleStat(key: BusinessHomeStatKey): boolean {
  return key !== 'lists';
}
