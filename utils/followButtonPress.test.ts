import { resolveFollowButtonPressIntent } from "./followButtonPress";

describe("resolveFollowButtonPressIntent", () => {
  it("returns noop while loading", () => {
    expect(resolveFollowButtonPressIntent(false, true)).toBe("noop");
    expect(resolveFollowButtonPressIntent(true, true)).toBe("noop");
  });

  it("returns confirm when already followed", () => {
    expect(resolveFollowButtonPressIntent(true, false)).toBe("confirm");
  });

  it("returns follow when not followed", () => {
    expect(resolveFollowButtonPressIntent(false, false)).toBe("follow");
  });
});
