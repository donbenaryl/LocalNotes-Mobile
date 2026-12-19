import { buildCollectionDiscoverFilters } from "@/utils/collectionDiscoverFilters";

describe("buildCollectionDiscoverFilters", () => {
  it("always includes own and unlocated collections", () => {
    expect(buildCollectionDiscoverFilters(null)).toEqual({
      include_own: true,
      include_unlocated: true,
    });
  });

  it("adds the location radius", () => {
    expect(
      buildCollectionDiscoverFilters({ latitude: 41.8, longitude: -87.6, radiusKm: 25 }),
    ).toEqual({
      include_own: true,
      include_unlocated: true,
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
