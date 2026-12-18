import { File, UploadType } from "expo-file-system";
import { AppHttpService } from "..";
import type { RNFile, ViewTrackingDTO } from "../types";
import type { AiWritingQuotaDAO, SuggestListDescriptionDAO, SuggestListDescriptionDTO, CreateListDTO, serchDTO, ListItemDAO, listDTO, Category, userListDTO, listedDTO, Comment, ListItemPublic, CreateListItemDTO, UpdateListItemDTO, Item, MatchHistogramDAO, PopularVibesDAO, PickVideo, PickVideoConfirmDTO, PickVideoPresignDAO, PickVideoPresignDTO, PresignedPostForm } from "./types";

const LOCAL_VIDEO_UPLOAD_PATH = "/video/local-upload";

/** Development disk upload. The host in the absolute URL is not used. */
function isLocalDiskUpload(url: string): boolean {
  try {
    return new URL(url).pathname.endsWith(LOCAL_VIDEO_UPLOAD_PATH);
  } catch {
    return false;
  }
}

function presignedFormBody(form: PresignedPostForm, file: RNFile): FormData {
  const body = new FormData();
  for (const [name, value] of Object.entries(form.fields)) {
    body.append(name, value);
  }
  body.append("file", file as never);
  return body;
}

class ListService extends AppHttpService{
    constructor() {
    super({
      baseURL: "/lists",
    });
    }
    async fetchLists(dto:listedDTO){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/",
        query:dto
      
      })
    }
     async fetchUserLists(dto:userListDTO){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:`/accounts/${dto.userId}`,
        query:dto,
      
      })
    }
    async fethFollowingList(category?:string){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path: "/following-lists",
        query: { category }
      })
    }
    async fetchPopularVibes(){
      return await this.SendRequest<PopularVibesDAO>({
        method:"get",
        path: "/list-items/tags/popular"
      })
    }
    async fethSimilarList(){
      return await this.SendRequest<Category[]>({
        method:"get",
        path: "/aggregated-categories"
      })
    }
    async pinLists(listId:string){
      return await this.SendRequest<ListItemDAO[]>({
        method:"post",
        path:`/${listId}/pin`,
      
      })
    }    
    async updateList(listId:string, dto:CreateListDTO){
      return await this.SendRequest<ListItemDAO>({
        method:"patch",
        path:`/${listId}`,
        body:dto
      })
    } 
    async retrieveList(listId:string){
      return await this.SendRequest<ListItemDAO>({
        method:"get",
        path:`/${listId}`,
      
      })
    }   
    async deleteList(listId:string){
      return await this.SendRequest<ListItemDAO[]>({
        method:"delete",
        path:`/${listId}`,
      
      })
    }
    async unpinLists(listId:string){
      return await this.SendRequest<ListItemDAO[]>({
        method:"delete",
        path:`/${listId}/pin`,
      })
    }
    async saveUnsaveList(listId:string){
      return await this.SendRequest({
        method:"post",
        path:`/${listId}/save`,
      })
    }
     async shareList(
      listId: string,
      body: { medium?: string | null; user_ids?: string[] } = {},
    ){
      return await this.SendRequest({
        method:"post",
        path:`/${listId}/share`,
        body,
      })
    }
    async shareListItem(itemId: string, userIds: string[]) {
      return await this.SendRequest({
        method: "post",
        path: `/items/${itemId}/share`,
        body: { user_ids: userIds },
      });
    }
        async likeUnlikeList(listId:string){
      return await this.SendRequest({
        method:"post",
        path:`/${listId}/like`,
      })
    }
    async fetchTrendingLists(dto?: { limit?: number }){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/trending-lists",
        query: dto,
      })
    }
    async fetchTopLists(){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/top-creators-lists",
      })
    }
    async fetchCommunityPicks(dto?: { limit?: number }){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/community-pick",
        query: dto,
      })
    }
    async fetchOtherLists(dto:listDTO){
      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/other-lists",
        query:dto,
      })
    }
async fetchListComments(listId: string, params?: { page?: number; parent_comment?: string }) {
  return await this.SendRequest<Comment[]>({
    method: "get",
    path: `/${listId}/comments`,
    query: params,  
  });
}
    async createListComment(listId:string, dto:{content:string; mentioned_account_ids?: string[]}, parent?: string){
      return await this.SendRequest<Comment>({
        method:"post",
        path:`/${listId}/comments`,
        body:dto,
        query: parent ? { parent_comment: parent } : undefined,
      })
    }
     async likeUnlikeComment(commentId:string){
      return await this.SendRequest({
        method:"post",
        path:`/comments/${commentId}/like`,
      })
    }
    async searchLists(dto:serchDTO){
      const query: Record<string, unknown> = {};
      if (dto.query) query.query = dto.query;
      if (dto.matchMin !== undefined) query.match_min = dto.matchMin;
      if (dto.matchMax !== undefined) query.match_max = dto.matchMax;
      if (dto.vibe?.length) query.vibe = dto.vibe.join(",");
      if (dto.personalitySides?.length) query.personality_sides = dto.personalitySides.join(",");
      if (dto.categoryIds?.length) query.category_ids = dto.categoryIds.join(",");
      if (dto.listItemId) query.list_item_id = dto.listItemId;
      if (dto.city) query.city = dto.city;
      if (dto.region) query.region = dto.region;
      if (dto.latitude !== undefined && dto.longitude !== undefined) {
        query.latitude = dto.latitude;
        query.longitude = dto.longitude;
        if (dto.radiusKm !== undefined) query.radius_km = dto.radiusKm;
      }
      if (dto.limit !== undefined) query.limit = dto.limit;
      if (dto.offset !== undefined) query.offset = dto.offset;
      if (dto.sortBy) query.sort_by = dto.sortBy;
      if (dto.sortOrder) query.sort_order = dto.sortOrder;
      if (dto.followingOnly) query.following_only = "true";
      if (dto.businessId) query.business_id = dto.businessId;

      return await this.SendRequest<ListItemDAO[]>({
        method:"get",
        path:"/search",
        query,
      })
    }

    async fetchListsMatchHistogram(dto: Omit<serchDTO, "matchMin" | "matchMax" | "limit" | "sortBy" | "sortOrder">) {
      const query: Record<string, unknown> = {};
      if (dto.query) query.query = dto.query;
      if (dto.vibe?.length) query.vibe = dto.vibe.join(",");
      if (dto.personalitySides?.length) query.personality_sides = dto.personalitySides.join(",");
      if (dto.categoryIds?.length) query.category_ids = dto.categoryIds.join(",");
      if (dto.city) query.city = dto.city;
      if (dto.region) query.region = dto.region;
      if (dto.latitude !== undefined && dto.longitude !== undefined) {
        query.latitude = dto.latitude;
        query.longitude = dto.longitude;
        if (dto.radiusKm !== undefined) query.radius_km = dto.radiusKm;
      }
      return await this.SendRequest<MatchHistogramDAO>({
        method: "get",
        path: "/search/match-histogram",
        query,
      });
    }

    async fetchPicksMatchHistogram(params?: {
      keyword?: string;
      vibes?: string[];
      personality_sides?: string[];
      category_ids?: string[];
      latitude?: number;
      longitude?: number;
      radius_km?: number;
      city?: string;
      region?: string;
      with_image?: boolean;
    }) {
      const query: Record<string, unknown> = {};
      if (params?.keyword) query.keyword = params.keyword;
      if (params?.vibes?.length) query.vibe = params.vibes.join(",");
      if (params?.personality_sides?.length) {
        query.personality_sides = params.personality_sides.join(",");
      }
      if (params?.category_ids?.length) {
        query.category_ids = params.category_ids.join(",");
      }
      if (params?.latitude !== undefined && params?.longitude !== undefined) {
        query.latitude = params.latitude;
        query.longitude = params.longitude;
        if (params?.radius_km !== undefined) query.radius_km = params.radius_km;
      }
      if (params?.city) query.city = params.city;
      if (params?.region) query.region = params.region;
      if (params?.with_image) query.with_image = "true";
      return await this.SendRequest<MatchHistogramDAO>({
        method: "get",
        path: "/list-items/match-histogram",
        query: Object.keys(query).length > 0 ? query : undefined,
      });
    }

    async createList(dto: CreateListDTO){
      return await this.SendRequest<ListItemDAO>({
        method:"post",
        path:"/",
        body:dto,
      })
    }

    async uploadListItemImage(file: RNFile, itemId: string) {
      return await this.SendUploadRequest<{ url: string; id: string }>({
        path: "/image",
        buildBody: () => {
          const body = new FormData();
          body.append("image", file as never);
          return body;
        },
        query: { item_id: itemId },
      });
    }

    async presignPickVideo(itemId: string, dto: PickVideoPresignDTO) {
      return await this.SendRequest<PickVideoPresignDAO, PickVideoPresignDTO>({
        method: "post",
        path: `/items/${itemId}/video/presign`,
        body: dto,
      });
    }

    /**
     * POSTs a file to a presigned form. Fields go first and the file last.
     * Development forms (path ends with `/video/local-upload`) go through the app axios client,
     * the same multipart path as pick photos. S3 forms use a native multipart upload so the Bearer
     * token is never sent to S3. The host on a local form is ignored; the app's API base is used instead.
     */
    async uploadToPresignedPost(form: PresignedPostForm, file: RNFile) {
      if (isLocalDiskUpload(form.url)) {
        const { error } = await this.SendUploadRequest<null>({
          path: LOCAL_VIDEO_UPLOAD_PATH,
          buildBody: () => presignedFormBody(form, file),
        });
        if (error) {
          return { error: { message: error.message, statusCode: error.statusCode } };
        }
        return { error: null };
      }
      try {
        // Native multipart upload (no Bearer token): presigned fields first, the file last, which
        // is what the S3 POST policy requires.
        const response = await new File(file.uri).upload(form.url, {
          httpMethod: "POST",
          uploadType: UploadType.MULTIPART,
          fieldName: "file",
          mimeType: file.type,
          parameters: form.fields,
        });
        if (response.status < 200 || response.status >= 300) {
          const code = /<Code>([^<]+)<\/Code>/.exec(response.body)?.[1];
          if (__DEV__) console.warn("Pick video S3 upload failed", response.status, response.body);
          return {
            error: {
              message: code ? `Video upload failed (${code})` : "Video upload failed",
              statusCode: response.status,
            },
          };
        }
        return { error: null };
      } catch (cause) {
        if (__DEV__) console.warn("Pick video S3 upload threw", cause);
        return { error: { message: "Video upload failed", statusCode: 0 } };
      }
    }

    async confirmPickVideo(itemId: string, dto: PickVideoConfirmDTO) {
      return await this.SendRequest<PickVideo, PickVideoConfirmDTO>({
        method: "post",
        path: `/items/${itemId}/video/confirm`,
        body: dto,
      });
    }

    async deletePickVideo(itemId: string) {
      return await this.SendRequest<null>({
        method: "delete",
        path: `/items/${itemId}/video`,
      });
    }

    /**
     * Full upload: presign, S3 upload of thumbnail and video, then confirm. Stops at the first
     * failure; confirm is never called unless both S3 uploads succeeded.
     */
    async uploadPickVideo(
      itemId: string,
      prepared: { videoFile: RNFile; thumbFile: RNFile; size: number; duration: number },
    ): Promise<{ error: { message: string; statusCode?: number } | null }> {
      const { data: presign, error: presignError } = await this.presignPickVideo(itemId, {
        content_type: "video/mp4",
        size_bytes: prepared.size,
      });
      const forms = presign?.data;
      if (presignError || !forms) {
        return { error: presignError ?? { message: "Video upload failed" } };
      }

      const thumbResult = await this.uploadToPresignedPost(forms.thumbnail, prepared.thumbFile);
      if (thumbResult.error) return thumbResult;
      const videoResult = await this.uploadToPresignedPost(forms.video, prepared.videoFile);
      if (videoResult.error) return videoResult;

      const { error: confirmError } = await this.confirmPickVideo(itemId, {
        duration_seconds: prepared.duration,
      });
      return { error: confirmError };
    }

    async suggestListDescription(dto: SuggestListDescriptionDTO) {
      return await this.SendRequest<SuggestListDescriptionDAO, SuggestListDescriptionDTO>({
        method: "post",
        path: "/ai/suggest-description",
        body: dto,
      });
    }

    async getAiWritingQuota() {
      return await this.SendRequest<AiWritingQuotaDAO>({
        method: "get",
        path: "/ai/quota",
      });
    }

    async deleteListImage(imageId: string) {
      return await this.SendRequest<null>({
        method: "delete",
        path: `/image/${imageId}`,
      });
    }

    async fetchListItems(params?: {
      keyword?: string;
      user_id?: string;
      is_favorite?: boolean;
      scope?: "mine" | "all";
      category_ids?: string[];
      vibes?: string[];
      personality_sides?: string[];
      match_min?: number;
      match_max?: number;
      limit?: number;
      offset?: number;
      latitude?: number;
      longitude?: number;
      radius_km?: number;
      city?: string;
      region?: string;
      with_image?: boolean;
      /** YYYY-MM-DD inclusive lower bound on pick created_at */
      date_from?: string;
      /** YYYY-MM-DD inclusive upper bound on pick created_at */
      date_to?: string;
      business_id?: string;
      sort_by?: "created_at" | "match" | "distance";
      sort_order?: "asc" | "desc";
      following_only?: boolean;
    }) {
      const query: {
        keyword?: string;
        user_id?: string;
        is_favorite?: string;
        scope?: "mine" | "all";
        category_ids?: string;
        vibe?: string;
        personality_sides?: string;
        match_min?: number;
        match_max?: number;
        limit?: number;
        offset?: number;
        latitude?: number;
        longitude?: number;
        radius_km?: number;
        city?: string;
        region?: string;
        with_image?: string;
        date_from?: string;
        date_to?: string;
        business_id?: string;
        sort_by?: "created_at" | "match" | "distance";
        sort_order?: "asc" | "desc";
        following_only?: string;
      } = {};
      if (params?.keyword) query.keyword = params.keyword;
      if (params?.user_id) query.user_id = params.user_id;
      if (params?.is_favorite) query.is_favorite = "true";
      if (params?.scope) query.scope = params.scope;
      if (params?.category_ids?.length) query.category_ids = params.category_ids.join(",");
      if (params?.vibes?.length) query.vibe = params.vibes.join(",");
      if (params?.personality_sides?.length) query.personality_sides = params.personality_sides.join(",");
      if (params?.match_min !== undefined) query.match_min = params.match_min;
      if (params?.match_max !== undefined) query.match_max = params.match_max;
      if (params?.limit !== undefined) query.limit = params.limit;
      if (params?.offset !== undefined) query.offset = params.offset;
      if (params?.latitude !== undefined && params?.longitude !== undefined) {
        query.latitude = params.latitude;
        query.longitude = params.longitude;
        if (params?.radius_km !== undefined) query.radius_km = params.radius_km;
      }
      if (params?.city) query.city = params.city;
      if (params?.region) query.region = params.region;
      if (params?.with_image) query.with_image = "true";
      if (params?.date_from) query.date_from = params.date_from;
      if (params?.date_to) query.date_to = params.date_to;
      if (params?.business_id) query.business_id = params.business_id;
      if (params?.sort_by) query.sort_by = params.sort_by;
      if (params?.sort_order) query.sort_order = params.sort_order;
      if (params?.following_only) query.following_only = "true";
      return await this.SendRequest<ListItemPublic[]>({
        method: "get",
        path: "/list-items",
        query: Object.keys(query).length > 0 ? query : undefined,
      });
    }

    async setListItemFavorite(itemId: string, favorite: boolean) {
      return await this.SendRequest<null>({
        method: favorite ? "post" : "delete",
        path: `/items/${itemId}/favorite`,
      });
    }

    async likeUnlikeListItem(itemId: string) {
      return await this.SendRequest<{ is_liked: boolean }>({
        method: "post",
        path: `/items/${itemId}/like`,
      });
    }

    async fetchListItem(itemId: string) {
      return await this.SendRequest<ListItemPublic>({
        method: "get",
        path: `/items/${itemId}`,
      });
    }

    async createListItem(dto: CreateListItemDTO) {
      return await this.SendRequest<Item>({
        method: "post",
        path: "/items",
        body: dto,
      });
    }

    async updateListItem(itemId: string, dto: UpdateListItemDTO) {
      return await this.SendRequest<ListItemPublic>({
        method: "patch",
        path: `/items/${itemId}`,
        body: dto,
      });
    }

    async deleteListItem(itemId: string) {
      return await this.SendRequest<null>({
        method: "delete",
        path: `/items/${itemId}`,
      });
    }

    async viewList(listId: string, dto: ViewTrackingDTO) {
      return await this.SendRequest<null>({
        method: "post",
        path: `/${listId}/view`,
        body: dto,
      });
    }

    async viewListItem(itemId: string, dto: ViewTrackingDTO) {
      return await this.SendRequest<null>({
        method: "post",
        path: `/items/${itemId}/view`,
        body: dto,
      });
    }


}

export default new ListService()