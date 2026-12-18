import { getSheetHeader } from "@/utils/collectionSheetHeader";

describe("getSheetHeader", () => {
  it("shows only the saved item's title at the root (no thumbnail)", () => {
    expect(getSheetHeader(undefined, { title: "Café Marly", imageUrl: "a.jpg" })).toEqual({
      kind: "item",
      subtitle: "Café Marly",
    });
  });

  it("handles a missing or empty preview", () => {
    expect(getSheetHeader(undefined, undefined)).toEqual({ kind: "item", subtitle: null });
    expect(getSheetHeader(undefined, { title: "", imageUrl: null })).toEqual({
      kind: "item",
      subtitle: null,
    });
  });

  it("shows the opened collection inside a level", () => {
    expect(
      getSheetHeader({ name: "Paris", cover_images: ["x", "y"] }, { title: "Café" }),
    ).toEqual({ kind: "collection", images: ["x", "y"], subtitle: "Paris" });
  });

  it("defaults missing cover images to null", () => {
    expect(getSheetHeader({ name: "Paris" }, undefined)).toEqual({
      kind: "collection",
      images: null,
      subtitle: "Paris",
    });
  });
});
