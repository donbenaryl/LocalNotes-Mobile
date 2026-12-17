import {
  FAB_MENU_BOTTOM_OFFSET,
  FOOTER_BOTTOM_OVERHANG,
  FOOTER_MIN_INSET,
  TOAST_BOTTOM_MARGIN,
  TOAST_GAP_ABOVE_FAB_MENU,
} from '@/constants/layout';
import { getToastBottomOffset } from './toastPosition';

const base = {
  insetBottom: 34,
  footerVisible: true,
  menuOpen: false,
  menuHeight: 0,
  embedded: false,
};

describe('getToastBottomOffset', () => {
  it('sits at the FAB menu position when the footer is visible and the menu closed', () => {
    expect(getToastBottomOffset(base)).toBe(
      34 - FOOTER_BOTTOM_OVERHANG + FAB_MENU_BOTTOM_OFFSET,
    );
  });

  it('lifts above the menu when it is open', () => {
    const closed = getToastBottomOffset(base);
    expect(
      getToastBottomOffset({ ...base, menuOpen: true, menuHeight: 150 }),
    ).toBe(closed + 150 + TOAST_GAP_ABOVE_FAB_MENU);
  });

  it('ignores a stale menu height while the menu is closed', () => {
    expect(getToastBottomOffset({ ...base, menuHeight: 150 })).toBe(
      getToastBottomOffset(base),
    );
  });

  it('floors the inset at FOOTER_MIN_INSET', () => {
    expect(getToastBottomOffset({ ...base, insetBottom: 0 })).toBe(
      FOOTER_MIN_INSET - FOOTER_BOTTOM_OVERHANG + FAB_MENU_BOTTOM_OFFSET,
    );
  });

  it('sits at the footer bar bottom edge when no footer is shown', () => {
    expect(getToastBottomOffset({ ...base, footerVisible: false })).toBe(
      34 - FOOTER_BOTTOM_OVERHANG,
    );
    expect(
      getToastBottomOffset({ ...base, footerVisible: false, insetBottom: 0 }),
    ).toBe(FOOTER_MIN_INSET - FOOTER_BOTTOM_OVERHANG);
  });

  it('hugs the bottom safe area when embedded in a modal', () => {
    expect(
      getToastBottomOffset({ ...base, embedded: true, menuOpen: true, menuHeight: 99 }),
    ).toBe(34 + TOAST_BOTTOM_MARGIN);
  });
});
