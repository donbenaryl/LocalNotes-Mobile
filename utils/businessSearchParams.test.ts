import { buildBusinessSearchParams } from "@/utils/businessSearchParams";
import {
  DEFAULT_SEARCH_RADIUS_KM,
  MILES_TO_KM,
} from "@/utils/searchAdvancedFilters";

const coordinates = { latitude: 14.5, longitude: 121 };

describe("buildBusinessSearchParams", () => {
  it("sends only the query when searching all locations", () => {
    expect(buildBusinessSearchParams("coffee", null, 5)).toEqual({
      query: "coffee",
    });
  });

  it("uses the default radius when distance is Any", () => {
    expect(buildBusinessSearchParams("", coordinates, null)).toEqual({
      query: "",
      ...coordinates,
      radiusKm: DEFAULT_SEARCH_RADIUS_KM,
    });
  });

  it("converts the distance filter to kilometres", () => {
    expect(buildBusinessSearchParams("", coordinates, 10).radiusKm).toBe(
      10 * MILES_TO_KM,
    );
  });
});
