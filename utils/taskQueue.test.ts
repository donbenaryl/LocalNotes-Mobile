import { createTaskQueue } from "@/utils/taskQueue";

describe("createTaskQueue", () => {
  it("never runs more than `concurrency` tasks at once and runs all of them", async () => {
    const run = createTaskQueue(2);
    let active = 0;
    let peak = 0;
    const task = async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active -= 1;
      return "ok";
    };

    const results = await Promise.all(Array.from({ length: 6 }, () => run(task)));

    expect(results).toEqual(Array(6).fill("ok"));
    expect(peak).toBe(2);
  });

  it("keeps running queued tasks after one rejects", async () => {
    const run = createTaskQueue(1);
    const failing = run(() => Promise.reject(new Error("boom")));
    const next = run(async () => "after");

    await expect(failing).rejects.toThrow("boom");
    await expect(next).resolves.toBe("after");
  });
});
