import {
  buildCollectionShareUrl,
  canSavePrivacy,
  canShareCollection,
  getMoveTargets,
} from "./collectionMenu";

describe("buildCollectionShareUrl", () => {
  it("joins origin and path with a single slash", () => {
    expect(buildCollectionShareUrl("https://x.app/", "/collections/1")).toBe("https://x.app/collections/1");
    expect(buildCollectionShareUrl("https://x.app", "collections/1")).toBe("https://x.app/collections/1");
  });
});

describe("canShareCollection", () => {
  it("is true only for public collections the viewer owns", () => {
    expect(canShareCollection({ privacy: "Public", is_owner: true })).toBe(true);
    expect(canShareCollection({ privacy: "Friends", is_owner: true })).toBe(false);
    expect(canShareCollection({ privacy: "Private", is_owner: true })).toBe(false);
    expect(canShareCollection({ privacy: "Public", is_owner: false })).toBe(false);
  });
});

describe("getMoveTargets", () => {
  const all = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("excludes the moved collection and its current parent", () => {
    expect(getMoveTargets(all, "a", "b")).toEqual([{ id: "c" }]);
  });
  it("keeps everything else when there is no parent", () => {
    expect(getMoveTargets(all, "a", null)).toEqual([{ id: "b" }, { id: "c" }]);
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
