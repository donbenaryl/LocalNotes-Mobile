export type OverlayHostScope = 'root' | 'listDetail';

/**
 * iOS can't present a native modal from a view controller that is already
 * presenting one, so while the list-detail sheet is open the overlays must be
 * rendered inside it. Only one host is active at a time.
 */
export function shouldRenderOverlayHost(scope: OverlayHostScope, listModalOpen: boolean): boolean {
  return scope === 'listDetail' ? listModalOpen : !listModalOpen;
}
