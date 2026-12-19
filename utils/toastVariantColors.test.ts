import {
  getToastIconColor,
  getToastNeutralIconColor,
  getToastSurfaceColors,
} from './toastVariantColors';

describe('toastVariantColors', () => {
  it('uses darker icon colors on the light pill (dark app theme)', () => {
    expect(getToastIconColor('success', 'dark')).toBe('#15803D');
    expect(getToastIconColor('error', 'dark')).toBe('#DC2626');
    expect(getToastIconColor('info', 'dark')).toBe('#2B8FD9');
    expect(getToastIconColor('warn', 'dark')).toBe('#BA7517');
  });

  it('uses lighter icon colors on the dark pill (light app theme)', () => {
    expect(getToastIconColor('success', 'light')).toBe('#4ADE80');
    expect(getToastIconColor('error', 'light')).toBe('#F87171');
    expect(getToastIconColor('info', 'light')).toBe('#60B0F0');
    expect(getToastIconColor('warn', 'light')).toBe('#FBBF24');
  });

  it('flips the neutral icon color with the scheme', () => {
    expect(getToastNeutralIconColor('dark')).toBe('#6B7280');
    expect(getToastNeutralIconColor('light')).toBe('#A79E92');
  });

  it('uses a dark pill with light text in the light app theme', () => {
    expect(getToastSurfaceColors('light')).toEqual({
      background: '#1A1714',
      text: '#FFFDF9',
    });
  });

  it('uses a light pill with dark text in the dark app theme', () => {
    expect(getToastSurfaceColors('dark')).toEqual({
      background: '#F7F3EC',
      text: '#1A1714',
    });
  });

  it('never renders text in the same color as the pill', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { background, text } = getToastSurfaceColors(scheme);
      expect(text).not.toBe(background);
    }
  });
});
