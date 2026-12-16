import { businessHomeStatAudience, isPeopleStat } from './businessHomeStatSheet';

describe('businessHomeStatAudience', () => {
  it('maps each tile to the endpoint that uses the same count filter', () => {
    expect(businessHomeStatAudience('views')).toBe('viewers');
    expect(businessHomeStatAudience('saves')).toBe('savers');
    expect(businessHomeStatAudience('redeemed')).toBe('redeemers');
    expect(businessHomeStatAudience('lists')).toBe('lists');
  });

  it('treats only the lists tile as a list sheet', () => {
    expect(isPeopleStat('views')).toBe(true);
    expect(isPeopleStat('saves')).toBe(true);
    expect(isPeopleStat('redeemed')).toBe(true);
    expect(isPeopleStat('lists')).toBe(false);
  });
});
