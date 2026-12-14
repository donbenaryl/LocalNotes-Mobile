import {
  hexToRgba,
  resolveExpandableFadeColor,
  truncateBodyForInlineToggle,
} from "./expandableText";

describe("truncateBodyForInlineToggle", () => {
  const lines = [
    { text: "First line of copy that fills the row ", width: 200 },
    { text: "Second line continues here with more ", width: 200 },
    { text: "Third line should not appear when clamped", width: 220 },
  ];

  it("returns null when text fits", () => {
    expect(truncateBodyForInlineToggle(lines.slice(0, 2), 2, 200, 40)).toBe(
      null,
    );
  });

  it("keeps earlier lines intact and shortens only the last visible line", () => {
    const result = truncateBodyForInlineToggle(lines, 2, 200, 40, 4);
    expect(result).not.toBeNull();
    expect(result!.startsWith(lines[0].text)).toBe(true);
    expect(result!.includes(lines[2].text)).toBe(false);
    // Last line reserved width: 200 - 40 - 4 = 156 → keep ~156/200 of chars, minus 1
    expect(result!.length).toBeLessThan(
      lines[0].text.length + lines[1].text.length,
    );
  });

  it("does not trim the last line when it already fits beside the toggle", () => {
    const shortLast = [
      { text: "Full first line stays untouched here ", width: 200 },
      { text: "Short", width: 40 },
      { text: "Overflow line", width: 100 },
    ];
    expect(truncateBodyForInlineToggle(shortLast, 2, 200, 40, 4)).toBe(
      "Full first line stays untouched here Short",
    );
  });
});

describe("hexToRgba", () => {
  it("converts six-digit hex", () => {
    expect(hexToRgba("#F7F3EC", 0)).toBe("rgba(247, 243, 236, 0)");
    expect(hexToRgba("#161412", 1)).toBe("rgba(22, 20, 18, 1)");
  });

  it("expands three-digit hex", () => {
    expect(hexToRgba("#abc", 0.5)).toBe("rgba(170, 187, 204, 0.5)");
  });
});

describe("resolveExpandableFadeColor", () => {
  it("returns page and card surfaces for light and dark", () => {
    expect(resolveExpandableFadeColor("page", false)).toBe("#F7F3EC");
    expect(resolveExpandableFadeColor("page", true)).toBe("#161412");
    expect(resolveExpandableFadeColor("card", false)).toBe("#FFFDF9");
    expect(resolveExpandableFadeColor("card", true)).toBe("#211E1B");
  });
});
