/** Part of the bottom inset already covered by the Modal sheet's built-in `pb-10`. */
const SHEET_BUILTIN_PADDING = 24;

/**
 * Extra spacer height a bottom sheet needs on edge-to-edge Android so its last
 * row clears the system navigation bar. Always 0 off Android.
 */
export function getAndroidSheetBottomInset(platformOS: string, insetBottom: number): number {
  if (platformOS !== "android") return 0;
  return Math.max(0, insetBottom - SHEET_BUILTIN_PADDING);
}
