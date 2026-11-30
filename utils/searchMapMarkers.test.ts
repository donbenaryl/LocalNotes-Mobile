import { buildPickMapMarkers } from "@/utils/searchMapMarkers";
import type { ListItemPublic } from "@/http/list-api/types";

function pick(
  id: string,
  latitude: number | undefined,
  longitude: number | undefined,
): ListItemPublic {
  return {
    id,
    business_name: `Pick ${id}`,
    location: { latitude, longitude, city: "Baguio" },
  } as unknown as ListItemPublic;
}

describe("buildPickMapMarkers", () => {
  it("drops non-finite and out-of-range coordinates", () => {
    const markers = buildPickMapMarkers([
      pick("nan", Number.NaN, 120),
      pick("inf", Number.POSITIVE_INFINITY, 120),
      pick("lat-high", 120.58, 16.39),
      pick("lng-high", 16.39, 200),
      pick("zero", 0, 0),
      pick("missing", undefined, undefined),
      pick("ok", 16.39, 120.58),
    ]);
    expect(markers).toHaveLength(1);
    expect(markers[0].items[0].id).toBe("ok");
  });

  it("groups picks that share a location into one marker", () => {
    const markers = buildPickMapMarkers([
      pick("a", 16.4, 120.6),
      pick("b", 16.4, 120.6),
    ]);
    expect(markers).toHaveLength(1);
    expect(markers[0].items).toHaveLength(2);
  });

  it("returns the same order regardless of input order", () => {
    const a = pick("a", 16.1, 120.1);
    const b = pick("b", 16.2, 120.2);
    const c = pick("c", 16.3, 120.3);
    const ids = (input: ListItemPublic[]) =>
      buildPickMapMarkers(input).map((marker) => marker.id);
    expect(ids([a, b, c])).toEqual(ids([c, a, b]));
  });
});
