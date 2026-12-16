import { createElement } from "react";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import { BRAND, BRAND_ON_DARK } from "@/constants/colors";

let mockScheme: "light" | "dark" = "light";
jest.mock("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: mockScheme }),
}));

/**
 * Regression: on Android, ScrollView/FlatList clone the refreshControl element and inject
 * `style` plus the scroll view as `children`. If the wrapper drops them, the list renders blank.
 */
describe("AppRefreshControl", () => {
  const child = createElement("child");
  const style = { flex: 1, marginBottom: 80 };

  const rendered = AppRefreshControl({
    refreshing: false,
    onRefresh: () => {},
    style,
    children: child,
  });

  it("forwards the style and children that Android injects", () => {
    expect(rendered.props.style).toBe(style);
    expect(rendered.props.children).toBe(child);
  });

  it("forwards refresh props", () => {
    expect(rendered.props.refreshing).toBe(false);
    expect(typeof rendered.props.onRefresh).toBe("function");
  });

  it("applies brand colours by default", () => {
    expect(rendered.props.tintColor).toBe(BRAND);
    expect(rendered.props.colors).toEqual([BRAND]);
  });

  it("uses the light brand colour in dark mode", () => {
    mockScheme = "dark";
    const dark = AppRefreshControl({ refreshing: false });
    mockScheme = "light";
    expect(dark.props.tintColor).toBe(BRAND_ON_DARK);
    expect(dark.props.colors).toEqual([BRAND_ON_DARK]);
  });

  it("lets callers override the colours", () => {
    const custom = AppRefreshControl({ refreshing: false, tintColor: "red" });
    expect(custom.props.tintColor).toBe("red");
  });
});
