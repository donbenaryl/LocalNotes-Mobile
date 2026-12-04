import { uploadFiles } from "./uploadFiles";

const file = (n: number) => ({ uri: `file:///${n}.jpg`, name: `${n}.jpg`, type: "image/jpeg" });

describe("uploadFiles", () => {
  it("uploads sequentially and counts successes", async () => {
    const order: string[] = [];
    const result = await uploadFiles([file(1), file(2)], async (f) => {
      order.push(f.name);
      return { error: null };
    });
    expect(order).toEqual(["1.jpg", "2.jpg"]);
    expect(result).toEqual({ uploaded: 2, failed: [] });
  });

  it("reports failures without stopping the batch", async () => {
    const result = await uploadFiles([file(1), file(2), file(3)], async (f) =>
      f.name === "2.jpg" ? { error: { message: "timeout" } } : { error: null },
    );
    expect(result.uploaded).toBe(2);
    expect(result.failed).toEqual([{ file: file(2), message: "timeout" }]);
  });

  it("converts thrown errors into failures", async () => {
    const result = await uploadFiles([file(1)], async () => {
      throw new Error("boom");
    });
    expect(result.failed).toEqual([{ file: file(1), message: "boom" }]);
  });
});
