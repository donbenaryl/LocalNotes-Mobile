/** Height a chrome part (header or tabs) contributes to the section chrome: 0 when hidden. */
export function resolveChromeHeight(hidden: boolean, measured: number): number {
  return hidden ? 0 : measured;
}

/** Total chrome height: sum of the parts' contributions (already 0 when hidden). */
export function sumChromeHeights(...heights: number[]): number {
  return heights.reduce((total, height) => total + height, 0);
}
