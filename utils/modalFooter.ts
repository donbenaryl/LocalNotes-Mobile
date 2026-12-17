const FOOTER_BASE_PADDING = 8;

/**
 * Bottom padding for a sheet footer. The home-indicator inset fades out as the
 * keyboard rises (progress 0 → 1), since the keyboard already covers that area.
 */
export function footerBottomPadding(insetBottom: number, keyboardProgress: number): number {
  "worklet";
  const clamped = Math.min(1, Math.max(0, keyboardProgress));
  return FOOTER_BASE_PADDING + insetBottom * (1 - clamped);
}
