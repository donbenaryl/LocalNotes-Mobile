export const TAB_BADGE_MAX = 99;

/** Formats a tab counter for badge display; null when nothing should render. */
export function formatTabBadge(stat: string | number | null | undefined): string | null {
  if (stat == null || stat === '') return null;
  if (typeof stat === 'number') {
    return stat > TAB_BADGE_MAX ? `${TAB_BADGE_MAX}+` : String(stat);
  }
  return stat;
}
