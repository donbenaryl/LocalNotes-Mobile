import { isFooterShown, shouldPublishFooterState } from './footerVisibility';

describe('isFooterShown', () => {
  it('is shown when focused and not hidden', () => {
    expect(isFooterShown({ isFocused: true, isFooterHidden: false })).toBe(true);
  });

  it('is not shown when a stack screen covers the tabs', () => {
    expect(isFooterShown({ isFocused: false, isFooterHidden: false })).toBe(false);
  });

  it('is not shown when the section hides it', () => {
    expect(isFooterShown({ isFocused: true, isFooterHidden: true })).toBe(false);
  });
});

describe('shouldPublishFooterState', () => {
  it('publishes only from the focused screen', () => {
    expect(shouldPublishFooterState({ isFocused: true })).toBe(true);
    expect(shouldPublishFooterState({ isFocused: false })).toBe(false);
  });
});
