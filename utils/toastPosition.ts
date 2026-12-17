import {
  FAB_MENU_BOTTOM_OFFSET,
  FOOTER_BOTTOM_OVERHANG,
  FOOTER_MIN_INSET,
  TOAST_BOTTOM_MARGIN,
  TOAST_GAP_ABOVE_FAB_MENU,
} from '@/constants/layout';

interface ToastBottomOffsetInput {
  insetBottom: number;
  footerVisible: boolean;
  menuOpen: boolean;
  menuHeight: number;
  /** Rendered inside a Modal window, which covers the footer. */
  embedded: boolean;
}

/**
 * Distance from the screen bottom to the toast stack's bottom edge. With the
 * footer visible this equals the FAB menu's bottom edge, lifted above the menu
 * while it is open. Without the footer it matches the footer bar's bottom edge;
 * inside a Modal window it hugs the bottom safe area.
 */
export function getToastBottomOffset({
  insetBottom,
  footerVisible,
  menuOpen,
  menuHeight,
  embedded,
}: ToastBottomOffsetInput): number {
  if (embedded) {
    return insetBottom + TOAST_BOTTOM_MARGIN;
  }
  if (!footerVisible) {
    // No footer on this screen: sit exactly where the footer bar would be.
    return Math.max(insetBottom, FOOTER_MIN_INSET) - FOOTER_BOTTOM_OVERHANG;
  }
  const base =
    Math.max(insetBottom, FOOTER_MIN_INSET) -
    FOOTER_BOTTOM_OVERHANG +
    FAB_MENU_BOTTOM_OFFSET;
  return menuOpen ? base + menuHeight + TOAST_GAP_ABOVE_FAB_MENU : base;
}
