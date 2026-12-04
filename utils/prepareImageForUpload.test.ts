jest.mock("expo-image-manipulator", () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: "jpeg" },
}));

import { ImageManipulator } from "expo-image-manipulator";
import { computeResizeTarget, prepareImageForUpload } from "./prepareImageForUpload";

describe("computeResizeTarget", () => {
  it("skips small images", () => {
    expect(computeResizeTarget(1200, 800)).toBeNull();
  });
  it("skips when dimensions unknown", () => {
    expect(computeResizeTarget(undefined, undefined)).toBeNull();
  });
  it("constrains the longer side", () => {
    expect(computeResizeTarget(4000, 3000)).toEqual({ width: 1600 });
    expect(computeResizeTarget(3000, 4000)).toEqual({ height: 1600 });
  });
});

describe("prepareImageForUpload", () => {
  const manipulate = ImageManipulator.manipulate as jest.Mock;

  it("returns a jpeg file with a .jpg name", async () => {
    const resize = jest.fn();
    const context = {
      resize,
      renderAsync: async () => ({ saveAsync: async () => ({ uri: "file:///out.jpg" }) }),
    };
    manipulate.mockReturnValue(context);
    const file = await prepareImageForUpload(
      { uri: "file:///in.heic", width: 4000, height: 3000, fileName: "IMG_1.HEIC", mimeType: "image/heic" },
      0,
    );
    expect(resize).toHaveBeenCalledWith({ width: 1600 });
    expect(file).toEqual({ uri: "file:///out.jpg", name: "IMG_1.jpg", type: "image/jpeg" });
  });

  it("falls back to the original asset if manipulation fails", async () => {
    manipulate.mockImplementation(() => {
      throw new Error("native failure");
    });
    const file = await prepareImageForUpload(
      { uri: "content://media/external/images/42", fileName: null, mimeType: null },
      1,
    );
    expect(file.uri).toBe("content://media/external/images/42");
    expect(file.name).toBe("image-1.jpg");
    expect(file.type).toBe("image/jpeg");
  });
});
