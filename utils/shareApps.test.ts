import { buildShareAppUrl } from './shareApps';

const base = { message: 'Hi — https://x.test/a?b=1', url: 'https://x.test/a?b=1' };

describe('buildShareAppUrl', () => {
  it('encodes the message for WhatsApp', () => {
    expect(buildShareAppUrl('whatsapp', { ...base, platform: 'ios' })).toBe(
      `whatsapp://send?text=${encodeURIComponent(base.message)}`,
    );
  });

  it('opens the Instagram share sheet with the message', () => {
    expect(buildShareAppUrl('instagram', { ...base, platform: 'ios' })).toBe(
      `instagram://sharesheet?text=${encodeURIComponent(base.message)}`,
    );
  });

  it('uses the platform-specific SMS body separator', () => {
    expect(buildShareAppUrl('sms', { ...base, platform: 'ios' })).toMatch(/^sms:&body=/);
    expect(buildShareAppUrl('sms', { ...base, platform: 'android' })).toMatch(/^sms:\?body=/);
  });

  it('returns null for link-only apps when there is no url', () => {
    const input = { message: 'Hi', url: null, platform: 'ios' };
    expect(buildShareAppUrl('messenger', input)).toBeNull();
    expect(buildShareAppUrl('facebook', input)).toBeNull();
  });
});
