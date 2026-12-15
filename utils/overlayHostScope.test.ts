import { shouldRenderOverlayHost } from './overlayHostScope';

describe('shouldRenderOverlayHost', () => {
  it('renders the root host only while the list modal is closed', () => {
    expect(shouldRenderOverlayHost('root', false)).toBe(true);
    expect(shouldRenderOverlayHost('root', true)).toBe(false);
  });

  it('renders the list-detail host only while the list modal is open', () => {
    expect(shouldRenderOverlayHost('listDetail', true)).toBe(true);
    expect(shouldRenderOverlayHost('listDetail', false)).toBe(false);
  });
});
