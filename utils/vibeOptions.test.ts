import { MOST_PICKED_VIBES, VIBE_OPTIONS } from "@/constants/vibes";
import { toVibeOptions, withSelectedVibes } from "./vibeOptions";

const v = (name: string) => ({ id: name, name, count: 1 });

describe("toVibeOptions", () => {
  it("maps API names and dedupes case-insensitively across sections", () => {
    const out = toVibeOptions({
      most_picked: [v("Cozy"), v("cozy")],
      more: [v("Cozy"), v(" Quiet ")],
    });
    expect(out).toEqual({ mostPicked: ["Cozy"], moreVibes: ["Quiet"] });
  });

  it("falls back to built-in vibes when empty or missing", () => {
    const expected = { mostPicked: MOST_PICKED_VIBES, moreVibes: VIBE_OPTIONS };
    expect(toVibeOptions(undefined)).toEqual(expected);
    expect(toVibeOptions({ most_picked: [], more: [] })).toEqual(expected);
  });

  it("keeps 10 built-in most-picked vibes, none repeated in the other list", () => {
    expect(MOST_PICKED_VIBES).toHaveLength(10);
    const more = VIBE_OPTIONS.map((x) => x.toLowerCase());
    expect(MOST_PICKED_VIBES.some((x) => more.includes(x.toLowerCase()))).toBe(false);
  });
});

describe("withSelectedVibes", () => {
  const base = { mostPicked: ["Cozy"], moreVibes: ["Quiet"] };

  it("keeps selected vibes that are missing from the lists", () => {
    expect(withSelectedVibes(base, ["cozy", "Legacy"])).toEqual({
      mostPicked: ["Cozy"],
      moreVibes: ["Legacy", "Quiet"],
    });
  });

  it("returns the same object when nothing is missing", () => {
    expect(withSelectedVibes(base, ["Quiet"])).toBe(base);
  });
});
