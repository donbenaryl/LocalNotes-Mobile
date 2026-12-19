import {
  resolveUserCoordinates,
  type DeviceLocationResult,
} from "@/utils/userCoordinates";

const device: DeviceLocationResult = {
  coordinates: { latitude: 1, longitude: 2, source: "device" },
  error: null,
};

describe("resolveUserCoordinates", () => {
  it("prefers the profile address over the device fix", () => {
    const result = resolveUserCoordinates(
      { latitude: 36.17, longitude: -115.14, city: "Las Vegas", region: "NV" },
      false,
      false,
      device,
    );
    expect(result.coordinates).toEqual({
      latitude: 36.17,
      longitude: -115.14,
      source: "profile",
      city: "Las Vegas",
      region: "NV",
    });
    expect(result.isLoading).toBe(false);
  });

  it("treats a 0,0 profile address as real coordinates (numbers, not missing)", () => {
    const result = resolveUserCoordinates({ latitude: 0, longitude: 0 }, false, false, undefined);
    expect(result.coordinates?.source).toBe("profile");
  });

  it("stays loading while the profile is loading", () => {
    const result = resolveUserCoordinates(undefined, true, false, undefined);
    expect(result.isLoading).toBe(true);
    expect(result.coordinates).toBeNull();
  });

  it("stays loading until the shared device lookup settles", () => {
    const result = resolveUserCoordinates({ latitude: null, longitude: null }, false, false, undefined);
    expect(result.isLoading).toBe(true);
  });

  it("falls back to the device fix when the profile has no coordinates", () => {
    const result = resolveUserCoordinates({ latitude: null, longitude: null }, false, false, device);
    expect(result.coordinates?.source).toBe("device");
    expect(result.isLoading).toBe(false);
  });

  it("settles with no coordinates and an error when the device lookup was denied", () => {
    const result = resolveUserCoordinates(null, false, false, {
      coordinates: null,
      error: "Location permission denied",
    });
    expect(result).toEqual({
      coordinates: null,
      isLoading: false,
      error: "Location permission denied",
    });
  });

  it("reports a profile error alongside profile coordinates", () => {
    const result = resolveUserCoordinates({ latitude: 1, longitude: 1 }, false, true, undefined);
    expect(result.error).toBe("Failed to load profile location");
  });
});
