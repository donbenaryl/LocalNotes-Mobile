import { getHomeSkeletonVariant } from "@/utils/homePicks";

describe("getHomeSkeletonVariant", () => {
  it("uses the picks grid skeleton for picks", () => {
    expect(getHomeSkeletonVariant("picks")).toBe("picks");
  });

  it("uses the list skeleton for lists and businesses", () => {
    expect(getHomeSkeletonVariant("lists")).toBe("lists");
    expect(getHomeSkeletonVariant("businesses")).toBe("lists");
  });
});
