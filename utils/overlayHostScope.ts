export type OverlayHostScope = 'root' | 'listDetail';

/**
 * iOS can't present a native modal from a view controller that is already
 * presenting one, so while a list-detail sheet is open the overlays must be
 * rendered inside it. The nested host is only mounted by the sheet while it is
 * visible; the root host stands down whenever any list sheet is open.
 */
export function shouldRenderOverlayHost(scope: OverlayHostScope, listModalOpen: boolean): boolean {
  return scope === 'listDetail' ? true : !listModalOpen;
}
