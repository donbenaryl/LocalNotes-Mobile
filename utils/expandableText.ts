export interface ExpandableTextLine {
  text: string;
  width: number;
}

/** Theme surfaces the collapsed fade blends into. */
export const EXPANDABLE_TEXT_SURFACE = {
  page: { light: "#F7F3EC", dark: "#161412" },
  card: { light: "#FFFDF9", dark: "#211E1B" },
} as const;

export type ExpandableTextSurface = keyof typeof EXPANDABLE_TEXT_SURFACE;

export function resolveExpandableFadeColor(
  surface: ExpandableTextSurface,
  isDark: boolean,
): string {
  const colors = EXPANDABLE_TEXT_SURFACE[surface];
  return isDark ? colors.dark : colors.light;
}

/** Converts `#RRGGBB` (or `#RGB`) to an `rgba(...)` string. */
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  if (full.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Builds collapsed body text so only the last visible line is shortened to
 * leave room for an inline toggle. Earlier lines keep full width.
 *
 * Returns `null` when the text already fits in `numberOfLines`.
 */
export function truncateBodyForInlineToggle(
  lines: readonly ExpandableTextLine[],
  numberOfLines: number,
  containerWidth: number,
  toggleWidth: number,
  gap = 4,
): string | null {
  if (numberOfLines < 1 || lines.length <= numberOfLines) return null;

  const visible = lines.slice(0, numberOfLines);
  const prefix = visible
    .slice(0, -1)
    .map((line) => line.text)
    .join("");
  const last = visible[visible.length - 1];
  if (!last) return null;

  if (containerWidth <= 0 || toggleWidth <= 0 || last.width <= 0) {
    return `${prefix}${last.text.trimEnd()}`;
  }

  const targetWidth = Math.max(0, containerWidth - toggleWidth - gap);
  if (last.width <= targetWidth) {
    return `${prefix}${last.text.trimEnd()}`;
  }

  const keep = Math.max(
    0,
    Math.floor(last.text.length * (targetWidth / last.width)) - 1,
  );
  return `${prefix}${last.text.slice(0, keep).trimEnd()}`;
}
