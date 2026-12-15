import {
  hasOthersCategory,
  isOthersCategoryName,
  sortOthersCategoryLast,
} from "@/utils/listCategories";

describe("sortOthersCategoryLast", () => {
  const a = { id: "a", name: "Food" };
  const b = { id: "b", name: "Sports" };

  it("moves Other to the end and keeps the rest in order", () => {
    const result = sortOthersCategoryLast([{ id: "o", name: "Other" }, a, b]);
    expect(result.map((c) => c.id)).toEqual(["a", "b", "o"]);
  });

  it("handles the legacy 'Others' name", () => {
    const result = sortOthersCategoryLast([a, { id: "o", name: "Others" }, b]);
    expect(result.map((c) => c.id)).toEqual(["a", "b", "o"]);
  });

  it("leaves lists without Other unchanged and does not mutate input", () => {
    const input = [a, b];
    expect(sortOthersCategoryLast(input)).toEqual([a, b]);
    const withOther = [{ id: "o", name: "Other" }, a];
    sortOthersCategoryLast(withOther);
    expect(withOther[0]!.id).toBe("o");
  });
});

describe("isOthersCategoryName", () => {
  it("matches the renamed 'Other' and the legacy 'Others'", () => {
    expect(isOthersCategoryName("Other")).toBe(true);
    expect(isOthersCategoryName(" others ")).toBe(true);
  });

  it("rejects other names", () => {
    expect(isOthersCategoryName("Food & Drinks")).toBe(false);
  });
});

describe("hasOthersCategory", () => {
  it("detects the catch-all category by name", () => {
    expect(hasOthersCategory([{ id: "1", name: "Other" }])).toBe(true);
    expect(hasOthersCategory([{ id: "2", name: "Sports" }])).toBe(false);
  });
});
