import { getSearchSkeletonSections } from "./searchSkeleton";

describe("getSearchSkeletonSections", () => {
  it("shows every section for the all tab, in SearchAll order", () => {
    expect(getSearchSkeletonSections("all")).toEqual([
      "picks",
      "lists",
      "collections",
      "people",
    ]);
  });

  it("maps single-content tabs to their own section", () => {
    expect(getSearchSkeletonSections("picks")).toEqual(["picks"]);
    expect(getSearchSkeletonSections("collections")).toEqual(["collections"]);
    expect(getSearchSkeletonSections("people")).toEqual(["people"]);
    expect(getSearchSkeletonSections("lists")).toEqual(["lists"]);
  });

  it("falls back to the list skeleton for places", () => {
    expect(getSearchSkeletonSections("places")).toEqual(["lists"]);
  });
});
