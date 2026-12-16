import { getFooterClearance } from './footerClearance';

describe('getFooterClearance', () => {
  it('covers the footer with no bottom inset', () => {
    expect(getFooterClearance(0)).toBe(104);
  });

  it('adds the iOS home-indicator inset', () => {
    expect(getFooterClearance(34)).toBe(138);
  });

  it('adds the Android 3-button nav bar inset', () => {
    expect(getFooterClearance(48)).toBe(152);
  });

  it('ignores negative insets', () => {
    expect(getFooterClearance(-10)).toBe(104);
  });
});
