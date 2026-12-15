import { PICK_DISMISS_DELAY_MS, openListFromPick } from "./openListFromPick";

describe("openListFromPick", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("closes immediately and defers opening until the dismiss delay", () => {
    const close = jest.fn();
    const open = jest.fn();

    openListFromPick({ close, open });

    expect(close).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();

    jest.advanceTimersByTime(PICK_DISMISS_DELAY_MS - 1);
    expect(open).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("does not open when cancelled", () => {
    const close = jest.fn();
    const open = jest.fn();

    const cancel = openListFromPick({ close, open });
    cancel();
    jest.advanceTimersByTime(PICK_DISMISS_DELAY_MS * 2);

    expect(open).not.toHaveBeenCalled();
  });
});
