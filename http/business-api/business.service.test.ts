import businessService from "./business.service";

const mockSendRequest = jest.fn();

jest.mock("..", () => ({
  AppHttpService: class {
    SendRequest(...args: unknown[]) {
      return mockSendRequest(...args);
    }
  },
}));

describe("business save endpoints", () => {
  beforeEach(() => mockSendRequest.mockReset());

  it("saves with POST /:id/save", async () => {
    await businessService.saveBusiness("b1");
    expect(mockSendRequest).toHaveBeenCalledWith({ method: "post", path: "/b1/save" });
  });

  it("unsaves with DELETE /:id/save", async () => {
    await businessService.unsaveBusiness("b1");
    expect(mockSendRequest).toHaveBeenCalledWith({ method: "delete", path: "/b1/save" });
  });

  it("lists saved businesses with GET /saved and a page", async () => {
    await businessService.fetchSavedBusinesses(2);
    expect(mockSendRequest).toHaveBeenCalledWith({
      method: "get",
      path: "/saved",
      query: { page: 2 },
    });
  });
});
