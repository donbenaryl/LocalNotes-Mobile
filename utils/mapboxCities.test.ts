jest.mock("@/http/environment.config", () => ({ mapboxToken: "test-token" }));

import { extractMapboxLocation, reverseGeocodeMapboxPlace } from "./mapboxCities";

const feature = {
  id: "place.1",
  text: "Lagos",
  center: [3.38, 6.52],
  place_type: ["place"],
  context: [
    { id: "region.1", text: "Lagos State" },
    { id: "country.1", text: "Nigeria" },
  ],
};

describe("extractMapboxLocation", () => {
  it("reads city, region, country and coordinates", () => {
    expect(extractMapboxLocation(feature)).toEqual({
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      latitude: 6.52,
      longitude: 3.38,
    });
  });
});

describe("reverseGeocodeMapboxPlace", () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    (global as unknown as { fetch: unknown }).fetch = fetchMock;
  });

  it("returns a location for the first feature", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ features: [feature] }) });
    const result = await reverseGeocodeMapboxPlace(6.52, 3.38);
    expect(result?.city).toBe("Lagos");
    expect(fetchMock.mock.calls[0][0]).toContain("/3.38,6.52.json");
  });

  it("returns null when there are no features", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ features: [] }) });
    expect(await reverseGeocodeMapboxPlace(0, 0)).toBeNull();
  });

  it("throws on a non-ok response", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    await expect(reverseGeocodeMapboxPlace(0, 0)).rejects.toThrow();
  });
});
