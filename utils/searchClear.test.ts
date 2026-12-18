import { clearSearchInput } from "./searchClear";

describe("clearSearchInput", () => {
  it("clears the text synchronously and defers the commit", () => {
    const calls: string[] = [];
    let scheduled: (() => void) | null = null;

    clearSearchInput({
      clearText: () => calls.push("clearText"),
      commit: () => calls.push("commit"),
      schedule: (task) => {
        calls.push("schedule");
        scheduled = task;
      },
    });

    expect(calls).toEqual(["clearText", "schedule"]);
    scheduled!();
    expect(calls).toEqual(["clearText", "schedule", "commit"]);
  });

  it("runs afterClear synchronously, before the deferred commit", () => {
    const calls: string[] = [];
    let scheduled: (() => void) | null = null;

    clearSearchInput({
      clearText: () => calls.push("clearText"),
      afterClear: () => calls.push("afterClear"),
      commit: () => calls.push("commit"),
      schedule: (task) => {
        scheduled = task;
      },
    });

    expect(calls).toEqual(["clearText", "afterClear"]);
    scheduled!();
    expect(calls).toEqual(["clearText", "afterClear", "commit"]);
  });

  it("defaults to requestAnimationFrame", () => {
    const raf = jest
      .spyOn(globalThis, "requestAnimationFrame")
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(0);
        return 1;
      });
    const commit = jest.fn();

    clearSearchInput({ clearText: jest.fn(), commit });

    expect(raf).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledTimes(1);
    raf.mockRestore();
  });
});
