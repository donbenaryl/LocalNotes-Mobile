import { VideoPrepareError, VideoTooLargeError, VideoTooLongError } from "./pickVideo";
import { pickVideoErrorKey, planVideoSync, toProgressPercent } from "./pickVideoSync";

jest.mock("expo-file-system", () => ({ File: class {} }));

describe("planVideoSync", () => {
  it("does nothing when nothing changed", () => {
    expect(planVideoSync({ hadExisting: false, removed: false, hasNewVideo: false })).toEqual({
      deleteExisting: false,
      upload: false,
    });
    expect(planVideoSync({ hadExisting: true, removed: false, hasNewVideo: false })).toEqual({
      deleteExisting: false,
      upload: false,
    });
  });

  it("uploads a first video without deleting", () => {
    expect(planVideoSync({ hadExisting: false, removed: false, hasNewVideo: true })).toEqual({
      deleteExisting: false,
      upload: true,
    });
  });

  it("deletes the old video before uploading a replacement", () => {
    expect(planVideoSync({ hadExisting: true, removed: false, hasNewVideo: true })).toEqual({
      deleteExisting: true,
      upload: true,
    });
  });

  it("deletes only when the user removed the existing video", () => {
    expect(planVideoSync({ hadExisting: true, removed: true, hasNewVideo: false })).toEqual({
      deleteExisting: true,
      upload: false,
    });
  });

  it("never deletes when there was no existing video", () => {
    expect(planVideoSync({ hadExisting: false, removed: true, hasNewVideo: false }).deleteExisting).toBe(false);
  });
});

describe("pickVideoErrorKey", () => {
  it("maps typed errors to their messages", () => {
    expect(pickVideoErrorKey(new VideoTooLargeError(6_000_000))).toBe("profile.picks.videoTooLarge");
    expect(pickVideoErrorKey(new VideoTooLongError(30))).toBe("profile.picks.videoTooLong");
    expect(pickVideoErrorKey(new VideoPrepareError("x"))).toBe("profile.picks.videoPrepareFailed");
  });

  it("falls back to the generic message for unknown errors", () => {
    expect(pickVideoErrorKey(new Error("x"))).toBe("profile.picks.videoPrepareFailed");
    expect(pickVideoErrorKey("nope")).toBe("profile.picks.videoPrepareFailed");
  });
});

describe("toProgressPercent", () => {
  it("handles fractions, percents and bad values", () => {
    expect(toProgressPercent(0.5)).toBe(50);
    expect(toProgressPercent(1)).toBe(100);
    expect(toProgressPercent(42)).toBe(42);
    expect(toProgressPercent(250)).toBe(100);
    expect(toProgressPercent(-1)).toBe(0);
    expect(toProgressPercent(NaN)).toBe(0);
  });
});
