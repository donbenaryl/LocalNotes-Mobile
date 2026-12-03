import {
  groupOpeningHours,
  hasAnyOpeningHours,
  isOpenNow,
  weekdayKeyForDate,
} from "./openingHoursSummary";
import type { OpeningHours } from "./openingHours";

const weekdays9to5: OpeningHours = {
  monday: { open: "09:00", close: "17:00" },
  tuesday: { open: "09:00", close: "17:00" },
  wednesday: { open: "09:00", close: "17:00" },
  thursday: { open: "09:00", close: "17:00" },
  friday: { open: "09:00", close: "17:00" },
};

describe("groupOpeningHours", () => {
  it("collapses consecutive identical days and closed days", () => {
    const groups = groupOpeningHours(weekdays9to5);
    expect(groups).toHaveLength(2);
    expect(groups[0].days).toHaveLength(5);
    expect(groups[0].open).toBe("09:00");
    expect(groups[1].days).toEqual(["saturday", "sunday"]);
    expect(groups[1].open).toBeNull();
  });
  it("treats empty input as all closed", () => {
    expect(groupOpeningHours(undefined)).toHaveLength(1);
  });
});

describe("hasAnyOpeningHours", () => {
  it("detects presence", () => {
    expect(hasAnyOpeningHours(weekdays9to5)).toBe(true);
    expect(hasAnyOpeningHours({})).toBe(false);
    expect(hasAnyOpeningHours(null)).toBe(false);
  });
});

describe("isOpenNow", () => {
  // 2024-01-01 is a Monday
  it("returns true inside hours, false outside or on closed days", () => {
    expect(weekdayKeyForDate(new Date(2024, 0, 1))).toBe("monday");
    expect(isOpenNow(weekdays9to5, new Date(2024, 0, 1, 10, 0))).toBe(true);
    expect(isOpenNow(weekdays9to5, new Date(2024, 0, 1, 18, 0))).toBe(false);
    expect(isOpenNow(weekdays9to5, new Date(2024, 0, 6, 10, 0))).toBe(false);
  });
  it("returns null with no hours", () => {
    expect(isOpenNow({}, new Date())).toBeNull();
  });
});
