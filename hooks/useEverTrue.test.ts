import { useEverTrue } from "./useEverTrue";

/** No hook renderer is installed, so `useState` is stubbed with a tiny fake. */
let mockState: boolean | undefined;
jest.mock("react", () => ({
  useState: (initial: boolean) => {
    if (mockState === undefined) mockState = initial;
    return [
      mockState,
      (next: boolean) => {
        mockState = next;
      },
    ];
  },
}));

beforeEach(() => {
  mockState = undefined;
});

describe("useEverTrue", () => {
  it("stays false until the value is true", () => {
    expect(useEverTrue(false)).toBe(false);
  });

  it("latches true after the value has been true", () => {
    expect(useEverTrue(false)).toBe(false);
    expect(useEverTrue(true)).toBe(true);
    expect(useEverTrue(false)).toBe(true);
  });
});
