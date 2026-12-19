import type { ToastType } from '../stores/useToastStore';

export type ToastColorScheme = 'light' | 'dark';

/**
 * Toast surfaces use the opposite of the app theme (dark app → light pill),
 * so icon colors are picked for the pill surface, not the app theme.
 */
const ICON_COLORS: Record<ToastType, { onLightPill: string; onDarkPill: string }> = {
  success: { onLightPill: '#15803D', onDarkPill: '#4ADE80' },
  error: { onLightPill: '#DC2626', onDarkPill: '#F87171' },
  info: { onLightPill: '#2B8FD9', onDarkPill: '#60B0F0' },
  warn: { onLightPill: '#BA7517', onDarkPill: '#FBBF24' },
};

const NEUTRAL_ICON = { onLightPill: '#6B7280', onDarkPill: '#A79E92' };

/** App theme 'dark' → light pill; app theme 'light' → dark pill. */
export function getToastIconColor(type: ToastType, scheme: ToastColorScheme): string {
  const colors = ICON_COLORS[type];
  return scheme === 'dark' ? colors.onLightPill : colors.onDarkPill;
}

export function getToastNeutralIconColor(scheme: ToastColorScheme): string {
  return scheme === 'dark' ? NEUTRAL_ICON.onLightPill : NEUTRAL_ICON.onDarkPill;
}

export interface ToastSurfaceColors {
  background: string;
  text: string;
}

/**
 * Pill background + text, picked from the same scheme as the icons so they can
 * never disagree. Hex values mirror the `ink`, `paper` and `dk-text` tokens in
 * `tailwind.config.js`. App theme 'light' → dark pill; 'dark' → light pill.
 */
export function getToastSurfaceColors(scheme: ToastColorScheme): ToastSurfaceColors {
  return scheme === 'dark'
    ? { background: '#F7F3EC', text: '#1A1714' }
    : { background: '#1A1714', text: '#FFFDF9' };
}
