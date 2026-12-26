import collectionService from "./collection.service";

const mockSendRequest = jest.fn();

jest.mock("..", () => ({
  AppHttpService: class {
    baseURL: string;
    constructor(params: { baseURL?: string }) {
      this.baseURL = params.baseURL ?? "";
    }
    SendRequest(args: Record<string, unknown>) {
      return mockSendRequest({ base: this.baseURL, ...args });
    }
  },
}));

describe("collectionService", () => {
  beforeEach(() => mockSendRequest.mockReset());

  it("lists my collections with the parent filter", async () => {
    await collectionService.fetchMyCollections({ parent: "root", page: 2 });
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/collections", method: "get", path: "/", query: { parent: "root", page: 2 },
    });
  });

  it("lists the visible children of a collection", async () => {
    await collectionService.fetchChildren("c1", { page: 2 });
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/collections", method: "get", path: "/c1/children/", query: { page: 2 },
    });
  });

  it("fetches profile collections under /accounts", async () => {
    await collectionService.fetchProfileCollections("u1", { page: 1, min_items: 2 });
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/accounts", method: "get", path: "/u1/collections/", query: { page: 1, min_items: 2 },
    });
  });

  it("creates a collection with an initial item in one call", async () => {
    const dto = { name: "Food", privacy: "Private" as const, item_type: "list" as const, item_id: "l1" };
    await collectionService.createCollection(dto);
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/collections", method: "post", path: "/", body: dto,
    });
  });

  it("queries membership by item type and id", async () => {
    await collectionService.fetchMembership("business", "b1");
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/collections", method: "get", path: "/membership/",
      query: { item_type: "business", item_id: "b1" },
    });
  });

  it("passes the parent level through to membership", async () => {
    await collectionService.fetchMembership("pick", "p1", { parent: "root", page: 2 });
    expect(mockSendRequest).toHaveBeenLastCalledWith({
      base: "/collections", method: "get", path: "/membership/",
      query: { parent: "root", page: 2, item_type: "pick", item_id: "p1" },
    });
  });

  it("removes and moves items by CollectionItem id", async () => {
    await collectionService.removeItem("c1", "row1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({
      base: "/collections", method: "delete", path: "/c1/items/row1/",
    });
    await collectionService.moveItem("c1", { item_id: "row1", destination: "c2" });
    expect(mockSendRequest).toHaveBeenLastCalledWith({
      base: "/collections", method: "post", path: "/c1/items/move/",
      body: { item_id: "row1", destination: "c2" },
    });
  });

  it("nests a collection and moves it to root with null", async () => {
    await collectionService.moveCollection("c1", null);
    expect(mockSendRequest).toHaveBeenCalledWith({
      base: "/collections", method: "post", path: "/c1/move/", body: { parent: null },
    });
  });

  it("saves, unsaves, updates, deletes and shares", async () => {
    await collectionService.saveCollection("c1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "post", path: "/c1/save/" });
    await collectionService.unsaveCollection("c1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "delete", path: "/c1/save/" });
    await collectionService.likeCollection("c1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "post", path: "/c1/like/" });
    await collectionService.updateCollection("c1", { name: "X" });
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "patch", path: "/c1/", body: { name: "X" } });
    await collectionService.deleteCollection("c1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "delete", path: "/c1/" });
    await collectionService.shareCollection("c1");
    expect(mockSendRequest).toHaveBeenLastCalledWith({ base: "/collections", method: "post", path: "/c1/share/" });
    await collectionService.shareCollectionWithUsers("c1", ["u1", "u2"]);
    expect(mockSendRequest).toHaveBeenLastCalledWith({
      base: "/collections", method: "post", path: "/c1/share-with-users/", body: { user_ids: ["u1", "u2"] },
    });
  });
});
