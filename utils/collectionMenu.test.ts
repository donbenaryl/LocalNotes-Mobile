import {
  buildCollectionShareUrl,
  canSavePrivacy,
  canSaveCollection,
  canShareCollection,
  buildMovePickerRows,
  canCreateInside,
  canNestUnder,
  buildCollectionHref,
} from "./collectionMenu";

describe("buildCollectionHref", () => {
  it("omits from when there is no origin", () => {
    expect(buildCollectionHref("c1")).toEqual({
      pathname: "/collections/[collectionId]",
      params: { collectionId: "c1" },
    });
  });

  it("adds from when opened from the profile", () => {
    expect(buildCollectionHref("c1", "profile").params).toEqual({
      collectionId: "c1",
      from: "profile",
    });
  });
});

describe("buildCollectionShareUrl", () => {
  it("joins origin and path with a single slash", () => {
    expect(buildCollectionShareUrl("https://x.app/", "/collections/1")).toBe("https://x.app/collections/1");
    expect(buildCollectionShareUrl("https://x.app", "collections/1")).toBe("https://x.app/collections/1");
  });
});

describe("canShareCollection", () => {
  it("is true for public collections (owner or viewer) only", () => {
    expect(canShareCollection({ privacy: "Public" })).toBe(true);
    expect(canShareCollection({ privacy: "Friends" })).toBe(false);
    expect(canShareCollection({ privacy: "Private" })).toBe(false);
  });
});

describe("canNestUnder", () => {
  it("allows a subtree only while depth + height stays within 3", () => {
    expect(canNestUnder(1, 1)).toBe(true);
    expect(canNestUnder(2, 1)).toBe(true);
    expect(canNestUnder(3, 1)).toBe(false);
    expect(canNestUnder(2, 2)).toBe(false);
    expect(canNestUnder(1, 3)).toBe(false);
    expect(canNestUnder(3, 0)).toBe(true);
  });
});

describe("canCreateInside", () => {
  it("is allowed at depth 1 and 2, not at the depth-3 cap", () => {
    expect(canCreateInside(1)).toBe(true);
    expect(canCreateInside(2)).toBe(true);
    expect(canCreateInside(3)).toBe(false);
  });
});

describe("buildMovePickerRows", () => {
  const all = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("hides the moved collection so it and its descendants are unreachable", () => {
    const rows = buildMovePickerRows(all, { excludeId: "a", depth: 1, subtreeHeight: 1 });
    expect(rows.map((r) => r.collection.id)).toEqual(["b", "c"]);
  });

  it("shows where it lives now but does not let it be chosen", () => {
    const rows = buildMovePickerRows(all, { currentId: "b", depth: 1, subtreeHeight: 1 });
    expect(rows.find((r) => r.collection.id === "b")).toMatchObject({ selectable: false, canOpen: true });
    expect(rows.find((r) => r.collection.id === "c")).toMatchObject({ selectable: true });
  });

  it("blocks targets that would make depth 4", () => {
    // A collection with one child level (height 2) cannot go under a depth-2 target.
    const rows = buildMovePickerRows(all, { depth: 2, subtreeHeight: 2 });
    expect(rows.every((r) => !r.selectable && !r.canOpen)).toBe(true);
  });

  it("lets items go into depth-3 collections but not browse deeper", () => {
    const rows = buildMovePickerRows(all, { depth: 3, subtreeHeight: 0 });
    expect(rows.every((r) => r.selectable && !r.canOpen)).toBe(true);
  });
});

describe("canSavePrivacy", () => {
  it("is disabled when privacy is unchanged", () => {
    expect(canSavePrivacy({ original: "Private", next: "Private", specificUserIds: [] })).toBe(false);
  });
  it("requires a person for Specific People", () => {
    expect(canSavePrivacy({ original: "Private", next: "Specific People", specificUserIds: [] })).toBe(false);
    expect(canSavePrivacy({ original: "Private", next: "Specific People", specificUserIds: ["u"] })).toBe(true);
  });
  it("allows a plain change", () => {
    expect(canSavePrivacy({ original: "Private", next: "Public", specificUserIds: [] })).toBe(true);
  });
});

describe("canSaveCollection", () => {
  it("allows saving only someone else's public collection", () => {
    expect(canSaveCollection({ privacy: "Public", is_owner: false })).toBe(true);
    expect(canSaveCollection({ privacy: "Public", is_owner: true })).toBe(false);
    expect(canSaveCollection({ privacy: "Private", is_owner: false })).toBe(false);
  });
});
