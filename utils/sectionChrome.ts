/** Height a chrome part (header or tabs) contributes to the section chrome: 0 when hidden. */
export function resolveChromeHeight(hidden: boolean, measured: number): number {
  return hidden ? 0 : measured;
}
