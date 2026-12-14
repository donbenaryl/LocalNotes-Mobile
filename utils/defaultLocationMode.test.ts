import { resolveDefaultLocationMode } from "./defaultLocationMode";

describe("resolveDefaultLocationMode", () => {
  it("uses auto when profile coordinates exist", () => {
    expect(resolveDefaultLocationMode({ latitude: 14.6, longitude: 121 })).toBe("auto");
  });

  it("uses auto when only device coordinates exist", () => {
    expect(resolveDefaultLocationMode({ latitude: 0, longitude: 0 })).toBe("auto");
  });

  it("falls back to all without coordinates", () => {
    expect(resolveDefaultLocationMode(null)).toBe("all");
    expect(resolveDefaultLocationMode(undefined)).toBe("all");
  });
});
