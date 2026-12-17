import { create } from 'zustand';

interface FabMenuStore {
  /** The footer (and its "+" button) is currently rendered. */
  footerVisible: boolean;
  /** The floating "+" action menu is open. */
  menuOpen: boolean;
  /** Measured height of the open menu's button column. */
  menuHeight: number;
  setFooterVisible: (visible: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setMenuHeight: (height: number) => void;
}

export const useFabMenuStore = create<FabMenuStore>((set) => ({
  footerVisible: false,
  menuOpen: false,
  menuHeight: 0,
  setFooterVisible: (footerVisible) => set({ footerVisible }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setMenuHeight: (menuHeight) => set({ menuHeight }),
}));
