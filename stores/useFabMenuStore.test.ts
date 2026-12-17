import { useFabMenuStore } from './useFabMenuStore';

describe('useFabMenuStore', () => {
  beforeEach(() =>
    useFabMenuStore.setState({
      footerVisible: false,
      menuOpen: false,
      menuHeight: 0,
    }),
  );

  it('starts with no footer and a closed menu', () => {
    const state = useFabMenuStore.getState();
    expect(state.footerVisible).toBe(false);
    expect(state.menuOpen).toBe(false);
    expect(state.menuHeight).toBe(0);
  });

  it('tracks footer visibility, menu state and height independently', () => {
    const { setFooterVisible, setMenuOpen, setMenuHeight } =
      useFabMenuStore.getState();
    setFooterVisible(true);
    setMenuOpen(true);
    setMenuHeight(120);
    expect(useFabMenuStore.getState()).toMatchObject({
      footerVisible: true,
      menuOpen: true,
      menuHeight: 120,
    });
    setMenuOpen(false);
    expect(useFabMenuStore.getState().footerVisible).toBe(true);
    expect(useFabMenuStore.getState().menuHeight).toBe(120);
  });
});
