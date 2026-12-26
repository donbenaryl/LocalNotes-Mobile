import { AppHttpService } from "..";
import type {
  AddCollectionItemDTO,
  CollectionDAO,
  CollectionDetailDAO,
  CollectionItemDAO,
  CollectionItemRefDAO,
  CollectionItemType,
  CollectionMembershipDAO,
  CollectionPageQuery,
  CollectionShareDAO,
  CreateCollectionDTO,
  MembershipQuery,
  DiscoverCollectionsQuery,
  MoveCollectionItemDTO,
  MyCollectionsQuery,
  ProfileCollectionsQuery,
  UpdateCollectionDTO,
} from "./types";

/** `GET /accounts/<id>/collections/` lives under /accounts, not /collections. */
class AccountCollectionsService extends AppHttpService {
  constructor() {
    super({ baseURL: "/accounts" });
  }

  async fetchProfileCollections(userId: string, query: ProfileCollectionsQuery = {}) {
    return await this.SendRequest<CollectionDAO[]>({
      method: "get",
      path: `/${userId}/collections/`,
      query,
    });
  }
}

class CollectionService extends AppHttpService {
  private readonly accountCollections = new AccountCollectionsService();

  constructor() {
    super({ baseURL: "/collections" });
  }

  async fetchMyCollections(query: MyCollectionsQuery = {}) {
    return await this.SendRequest<CollectionDAO[]>({
      method: "get",
      path: "/",
      query,
    });
  }

  /** Direct children the viewer may see (each child's own privacy applies). */
  async fetchChildren(collectionId: string, query: CollectionPageQuery = {}) {
    return await this.SendRequest<CollectionDAO[]>({
      method: "get",
      path: `/${collectionId}/children/`,
      query,
    });
  }

  async fetchProfileCollections(userId: string, query: ProfileCollectionsQuery = {}) {
    return await this.accountCollections.fetchProfileCollections(userId, query);
  }

  async fetchDiscoverCollections(query: DiscoverCollectionsQuery = {}) {
    return await this.SendRequest<CollectionDAO[]>({
      method: "get",
      path: "/discover/",
      query,
    });
  }

  async fetchSavedCollections(query: CollectionPageQuery = {}) {
    return await this.SendRequest<CollectionDAO[]>({
      method: "get",
      path: "/saved/",
      query,
    });
  }

  async fetchMembership(
    itemType: CollectionItemType,
    itemId: string,
    query: MembershipQuery = {},
  ) {
    return await this.SendRequest<CollectionMembershipDAO[]>({
      method: "get",
      path: "/membership/",
      query: { ...query, item_type: itemType, item_id: itemId },
    });
  }

  async retrieveCollection(collectionId: string) {
    return await this.SendRequest<CollectionDetailDAO>({
      method: "get",
      path: `/${collectionId}/`,
    });
  }

  async createCollection(dto: CreateCollectionDTO) {
    return await this.SendRequest<CollectionDAO, CreateCollectionDTO>({
      method: "post",
      path: "/",
      body: dto,
    });
  }

  async updateCollection(collectionId: string, dto: UpdateCollectionDTO) {
    return await this.SendRequest<CollectionDAO, UpdateCollectionDTO>({
      method: "patch",
      path: `/${collectionId}/`,
      body: dto,
    });
  }

  async deleteCollection(collectionId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/${collectionId}/`,
    });
  }

  /** Nest under `parent`, or move to the root with `null`. */
  async moveCollection(collectionId: string, parent: string | null) {
    return await this.SendRequest<CollectionDAO, { parent: string | null }>({
      method: "post",
      path: `/${collectionId}/move/`,
      body: { parent },
    });
  }

  async fetchItems(collectionId: string, query: CollectionPageQuery = {}) {
    return await this.SendRequest<CollectionItemDAO[]>({
      method: "get",
      path: `/${collectionId}/items/`,
      query,
    });
  }

  async addItem(collectionId: string, dto: AddCollectionItemDTO) {
    return await this.SendRequest<CollectionItemRefDAO, AddCollectionItemDTO>({
      method: "post",
      path: `/${collectionId}/items/`,
      body: dto,
    });
  }

  /** `collectionItemId` is the `CollectionItem` row id, not the target id. */
  async removeItem(collectionId: string, collectionItemId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/${collectionId}/items/${collectionItemId}/`,
    });
  }

  async moveItem(collectionId: string, dto: MoveCollectionItemDTO) {
    return await this.SendRequest<
      { id: string; collection_id: string },
      MoveCollectionItemDTO
    >({
      method: "post",
      path: `/${collectionId}/items/move/`,
      body: dto,
    });
  }

  async saveCollection(collectionId: string) {
    return await this.SendRequest<{ is_saved: boolean }>({
      method: "post",
      path: `/${collectionId}/save/`,
    });
  }

  async likeCollection(collectionId: string) {
    return await this.SendRequest<{ is_liked: boolean }>({
      method: "post",
      path: `/${collectionId}/like/`,
    });
  }

  async unsaveCollection(collectionId: string) {
    return await this.SendRequest<{ is_saved: boolean }>({
      method: "delete",
      path: `/${collectionId}/save/`,
    });
  }

  async shareCollection(collectionId: string) {
    return await this.SendRequest<CollectionShareDAO>({
      method: "post",
      path: `/${collectionId}/share/`,
    });
  }

  async shareCollectionWithUsers(collectionId: string, userIds: string[]) {
    return await this.SendRequest<null>({
      method: "post",
      path: `/${collectionId}/share-with-users/`,
      body: { user_ids: userIds },
    });
  }
}

export default new CollectionService();
