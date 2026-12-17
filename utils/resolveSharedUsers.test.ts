import accountService from "@/http/account-api/account.services";
import { resolveSharedUsers } from "./resolveSharedUsers";

jest.mock("@/http/account-api/account.services", () => ({
  __esModule: true,
  default: { fetchOtherUser: jest.fn() },
}));

const fetchOtherUser = accountService.fetchOtherUser as jest.Mock;

describe("resolveSharedUsers", () => {
  beforeEach(() => fetchOtherUser.mockReset());

  it("returns [] without calling the API for no ids", async () => {
    expect(await resolveSharedUsers([])).toEqual([]);
    expect(fetchOtherUser).not.toHaveBeenCalled();
  });

  it("maps profiles and falls back to the raw id on failure", async () => {
    fetchOtherUser.mockImplementation(async (id: string) => {
      if (id === "bad") throw new Error("nope");
      return { data: { data: { name: "Ann", username: "ann", first_name: "A", last_name: "N", profile_image_url: null } } };
    });
    const out = await resolveSharedUsers(["good", "bad"]);
    expect(out[0]).toMatchObject({ id: "good", name: "Ann", username: "ann" });
    expect(out[1]).toEqual({ id: "bad", name: "bad" });
  });
});
