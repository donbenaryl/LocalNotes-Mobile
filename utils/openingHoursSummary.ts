import {
  WEEKDAY_KEYS,
  normalizeOpeningHours,
  type OpeningHours,
  type WeekdayKey,
} from "./openingHours";

export interface HoursGroup {
  days: WeekdayKey[];
  open: string | null;
  close: string | null;
}

/** True when at least one day has both an open and close time. */
export function hasAnyOpeningHours(hours: OpeningHours | null | undefined): boolean {
  const normalized = normalizeOpeningHours(hours);
  return WEEKDAY_KEYS.some((d) => normalized[d]?.open && normalized[d]?.close);
}

/** Collapse consecutive days (Mon-Sun order) that share identical hours. */
export function groupOpeningHours(
  hours: OpeningHours | null | undefined,
): HoursGroup[] {
  const normalized = normalizeOpeningHours(hours);
  const groups: HoursGroup[] = [];
  for (const day of WEEKDAY_KEYS) {
    const entry = normalized[day]!;
    const isOpen = Boolean(entry.open && entry.close);
    const open = isOpen ? entry.open : null;
    const close = isOpen ? entry.close : null;
    const last = groups[groups.length - 1];
    if (last && last.open === open && last.close === close) {
      last.days.push(day);
    } else {
      groups.push({ days: [day], open, close });
    }
  }
  return groups;
}

/** JS Date -> weekday key (Monday first). */
export function weekdayKeyForDate(date: Date): WeekdayKey {
  return WEEKDAY_KEYS[(date.getDay() + 6) % 7];
}

/** Whether the branch is open at `now` (device time). Null when no hours are set. */
export function isOpenNow(
  hours: OpeningHours | null | undefined,
  now: Date = new Date(),
): boolean | null {
  if (!hasAnyOpeningHours(hours)) return null;
  const entry = normalizeOpeningHours(hours)[weekdayKeyForDate(now)]!;
  if (!entry.open || !entry.close) return false;
  const toMinutes = (v: string) => {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  };
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= toMinutes(entry.open) && current < toMinutes(entry.close);
}
