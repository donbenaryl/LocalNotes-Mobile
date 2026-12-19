import {
  SWIPE_BACK_DISTANCE,
  SWIPE_BACK_VELOCITY,
  shouldCommitSwipeBack,
} from "./swipeBack";

describe("shouldCommitSwipeBack", () => {
  it("commits on a long right swipe", () => {
    expect(shouldCommitSwipeBack(SWIPE_BACK_DISTANCE + 1, 0)).toBe(true);
  });

  it("commits on a fast right flick", () => {
    expect(shouldCommitSwipeBack(10, SWIPE_BACK_VELOCITY + 1)).toBe(true);
  });

  it("ignores short, slow swipes", () => {
    expect(shouldCommitSwipeBack(SWIPE_BACK_DISTANCE, SWIPE_BACK_VELOCITY)).toBe(false);
  });

  it("ignores left swipes", () => {
    expect(shouldCommitSwipeBack(-200, -2000)).toBe(false);
  });
});
