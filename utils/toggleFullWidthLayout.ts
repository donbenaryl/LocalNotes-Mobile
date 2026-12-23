/**
 * Split a full-width toggle track so segments stay equal whenever they fit.
 * Labels that cannot fit the current equal share keep their intrinsic width;
 * leftover space is shared equally by the rest. If even intrinsic widths
 * overflow, those intrinsic widths are returned so the row can scroll.
 */
export function distributeFullWidthToggleSizes(
  containerWidth: number,
  intrinsicWidths: number[],
  gap: number,
  padding: number,
): number[] {
  const count = intrinsicWidths.length;
  if (count === 0) return [];

  const intrinsic = [...intrinsicWidths];
  if (containerWidth <= 0) return intrinsic;

  const available =
    containerWidth - padding * 2 - gap * Math.max(0, count - 1);
  const intrinsicSum = intrinsic.reduce((sum, width) => sum + width, 0);

  if (available <= 0 || intrinsicSum > available) {
    return intrinsic;
  }

  const sizes = intrinsic.map(() => 0);
  let remainingWidth = available;
  let remainingIndices = intrinsic.map((_, index) => index);

  while (remainingIndices.length > 0) {
    const equalShare = remainingWidth / remainingIndices.length;
    const overflowIndices = remainingIndices.filter(
      (index) => intrinsic[index] > equalShare,
    );

    if (overflowIndices.length === 0) {
      for (const index of remainingIndices) {
        sizes[index] = equalShare;
      }
      break;
    }

    const overflowSet = new Set(overflowIndices);
    for (const index of overflowIndices) {
      sizes[index] = intrinsic[index];
      remainingWidth -= intrinsic[index];
    }
    remainingIndices = remainingIndices.filter(
      (index) => !overflowSet.has(index),
    );

    if (remainingWidth < 0) {
      for (const index of remainingIndices) {
        sizes[index] = intrinsic[index];
      }
      break;
    }
  }

  return sizes;
}
