import { shouldRenderOverlayHost } from './overlayHostScope';

describe('shouldRenderOverlayHost', () => {
  it('renders the root host only while no list modal is open', () => {
    expect(shouldRenderOverlayHost('root', false)).toBe(true);
    expect(shouldRenderOverlayHost('root', true)).toBe(false);
  });

  it('always renders the list-detail host (its sheet gates it on visibility)', () => {
    expect(shouldRenderOverlayHost('listDetail', true)).toBe(true);
    expect(shouldRenderOverlayHost('listDetail', false)).toBe(true);
  });
});
