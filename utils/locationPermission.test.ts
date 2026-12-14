import { getEnableLocationAction, shouldShowLaunchPrompt } from "./locationPermission";

describe("getEnableLocationAction", () => {
  it("offers nothing when permission is granted", () => {
    expect(
      getEnableLocationAction({ status: "granted", canAskAgain: true, hasProfileCoords: false }),
    ).toBe("none");
  });

  it("offers nothing when a home address is set", () => {
    expect(
      getEnableLocationAction({ status: "denied", canAskAgain: false, hasProfileCoords: true }),
    ).toBe("none");
  });

  it("offers nothing until the status is known", () => {
    expect(
      getEnableLocationAction({ status: "unknown", canAskAgain: true, hasProfileCoords: false }),
    ).toBe("none");
  });

  it("requests permission when undetermined or re-askable", () => {
    expect(
      getEnableLocationAction({ status: "undetermined", canAskAgain: true, hasProfileCoords: false }),
    ).toBe("request");
    expect(
      getEnableLocationAction({ status: "denied", canAskAgain: true, hasProfileCoords: false }),
    ).toBe("request");
  });

  it("opens settings when denied and cannot ask again", () => {
    expect(
      getEnableLocationAction({ status: "denied", canAskAgain: false, hasProfileCoords: false }),
    ).toBe("settings");
  });
});

describe("shouldShowLaunchPrompt", () => {
  const base = { action: "request", profileLoaded: true, alreadyPrompted: false } as const;

  it("prompts when location is off and nothing was asked this launch", () => {
    expect(shouldShowLaunchPrompt(base)).toBe(true);
    expect(shouldShowLaunchPrompt({ ...base, action: "settings" })).toBe(true);
  });

  it("does not prompt when nothing to enable (granted or home address)", () => {
    expect(shouldShowLaunchPrompt({ ...base, action: "none" })).toBe(false);
  });

  it("does not prompt while the profile is loading", () => {
    expect(shouldShowLaunchPrompt({ ...base, profileLoaded: false })).toBe(false);
  });

  it("prompts only once per launch", () => {
    expect(shouldShowLaunchPrompt({ ...base, alreadyPrompted: true })).toBe(false);
  });
});
