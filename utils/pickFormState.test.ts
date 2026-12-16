import { isPickSaveDisabled, type PickSaveState } from "./pickFormState";

const ready: PickSaveState = {
  name: "Cafe",
  categoryCount: 1,
  branchSelectionMissing: false,
  loading: false,
  isSubmitting: false,
  isVideoPreparing: false,
};

describe("isPickSaveDisabled", () => {
  it("is enabled when the form is complete", () => {
    expect(isPickSaveDisabled(ready)).toBe(false);
  });

  it("is disabled while a video is being prepared", () => {
    expect(isPickSaveDisabled({ ...ready, isVideoPreparing: true })).toBe(true);
  });

  it.each([
    { name: "   " },
    { categoryCount: 0 },
    { branchSelectionMissing: true },
    { loading: true },
    { isSubmitting: true },
  ])("is disabled for %o", (override) => {
    expect(isPickSaveDisabled({ ...ready, ...override })).toBe(true);
  });
});
