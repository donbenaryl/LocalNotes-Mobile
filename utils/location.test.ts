import { formatCity, formatFullAddress } from "./location";

describe("formatCity", () => {
  it("returns the city only", () => {
    expect(formatCity({ city: "Austin", region: "TX", country: "US" })).toBe("Austin");
  });
  it("falls back to region then country", () => {
    expect(formatCity({ region: "TX", country: "US" })).toBe("TX");
    expect(formatCity({ country: "US" })).toBe("US");
    expect(formatCity(null)).toBe("");
  });
});

describe("formatFullAddress", () => {
  it("joins street, city, region and postal code", () => {
    expect(
      formatFullAddress({
        street_address: "1 Main St",
        city: "Austin",
        region: "TX",
        postal_code: "78701",
        country: "US",
      }),
    ).toBe("1 Main St, Austin, TX, 78701");
  });
  it("skips a missing street", () => {
    expect(formatFullAddress({ city: "Austin", region: "TX" })).toBe("Austin, TX");
  });
  it("falls back to country and handles empty input", () => {
    expect(formatFullAddress({ country: "US" })).toBe("US");
    expect(formatFullAddress(undefined)).toBe("");
  });
});
