import {
  buildCollectionDiscoverFilters,
  buildProfileCollectionsQuery,
} from "@/utils/collectionDiscoverFilters";

describe("buildCollectionDiscoverFilters", () => {
  it("always includes own and unlocated collections", () => {
    expect(buildCollectionDiscoverFilters(null)).toEqual({
      include_own: true,
      include_unlocated: true,
      min_items: 2,
    });
  });

  it("adds the location radius", () => {
    expect(
      buildCollectionDiscoverFilters({ latitude: 41.8, longitude: -87.6, radiusKm: 25 }),
    ).toEqual({
      include_own: true,
      include_unlocated: true,
      min_items: 2,
      latitude: 41.8,
      longitude: -87.6,
      radius_km: 25,
    });
  });

  it("adds the query only when set", () => {
    expect(buildCollectionDiscoverFilters(undefined, "ramen").query).toBe("ramen");
    expect(buildCollectionDiscoverFilters(undefined, "")).not.toHaveProperty("query");
  });
});

describe("buildProfileCollectionsQuery", () => {
  it("asks for the page with the item minimum", () => {
    expect(buildProfileCollectionsQuery(3)).toEqual({ page: 3, min_items: 2 });
  });
});
