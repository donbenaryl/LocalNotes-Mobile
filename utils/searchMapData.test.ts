import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";
import { selectSearchMapInputs } from "@/utils/searchMapData";
import { getMarkerSetKey, planMarkerSwap } from "@/utils/searchMapMarkerSwap";

const picks = [{ id: "pick-1" }] as unknown as ListItemPublic[];
const lists = [{ id: "list-1" }] as unknown as ListItemDAO[];
const people = [{ id: "person-1" }] as unknown as UnifiedSearchPersonDAO[];
const sources = { picks, lists, people };

describe("selectSearchMapInputs", () => {
  it("shows picks, lists and people on the All tab", () => {
    expect(selectSearchMapInputs("all", sources)).toEqual({
      mode: "all",
      picks,
      lists,
      people,
    });
  });

  it("shows only picks on the Picks tab", () => {
    const result = selectSearchMapInputs("picks", sources);
    expect(result.picks).toBe(picks);
    expect(result.lists).toBeUndefined();
    expect(result.people).toBeUndefined();
  });

  it("shows only lists on the Lists tab", () => {
    const result = selectSearchMapInputs("lists", sources);
    expect(result.lists).toBe(lists);
    expect(result.picks).toBeUndefined();
    expect(result.people).toBeUndefined();
  });

  it("shows only people on the People tab", () => {
    const result = selectSearchMapInputs("people", sources);
    expect(result.mode).toBe("people");
    expect(result.people).toBe(people);
  });

  it("shows no pins on the Collections tab, with a stable empty list", () => {
    const first = selectSearchMapInputs("collections", sources);
    const second = selectSearchMapInputs("collections", sources);
    expect(first.lists).toEqual([]);
    expect(first.picks).toBeUndefined();
    expect(first.people).toBeUndefined();
    expect(second.lists).toBe(first.lists);
  });
});

describe("planMarkerSwap", () => {
  it("does nothing when the pin set is unchanged", () => {
    expect(
      planMarkerSwap({ stagedKey: "a|b", stagedCount: 2, currentKey: "a|b" }),
    ).toBe("idle");
  });

  it("clears existing pins before inserting a different set", () => {
    expect(
      planMarkerSwap({ stagedKey: "a|b", stagedCount: 2, currentKey: "c" }),
    ).toBe("clear");
  });

  it("inserts straight away when the map has no pins", () => {
    expect(
      planMarkerSwap({ stagedKey: "", stagedCount: 0, currentKey: "c" }),
    ).toBe("apply");
  });

  it("inserts after a deliberate clear", () => {
    expect(
      planMarkerSwap({ stagedKey: null, stagedCount: 0, currentKey: "c" }),
    ).toBe("apply");
  });

  it("settles to idle when the target is an empty set", () => {
    expect(
      planMarkerSwap({ stagedKey: "", stagedCount: 0, currentKey: "" }),
    ).toBe("idle");
  });
});

describe("getMarkerSetKey", () => {
  it("is order-sensitive and ignores other marker fields", () => {
    expect(getMarkerSetKey([{ id: "a" }, { id: "b" }])).toBe("a|b");
    expect(getMarkerSetKey([{ id: "b" }, { id: "a" }])).toBe("b|a");
    expect(getMarkerSetKey([])).toBe("");
  });
});
