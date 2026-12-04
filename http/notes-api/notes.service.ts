import { AppHttpService } from "..";
import type { RNFile, ViewTrackingDTO } from "../types";
import type {
  NoteDAO,
  NoteCategoryDAO,
  UpsertNoteDTO,
  RedeemCodeLookupDAO,
  RedeemNoteResultDAO,
} from "./types";

class NotesService extends AppHttpService {
  constructor() {
    super({
      baseURL: "/notes",
    });
  }

  async fetchNotes(query?: { search?: string; page?: number }) {
    return await this.SendRequest<NoteDAO[]>({
      method: "get",
      path: "/",
      query: query && Object.keys(query).length > 0 ? query : undefined,
    });
  }

  async fetchUserNotes(
    userId: string,
    query?: {
      search?: string;
      page?: number;
      category?: string;
      longitude?: number;
      latitude?: number;
      radius_km?: number;
    },
  ) {
    return await this.SendRequest<NoteDAO[]>({
      method: "get",
      path: `/users/${userId}`,
      query: query && Object.keys(query).length > 0 ? query : undefined,
    });
  }

  async fetchFeed(query?: {
    search?: string;
    page?: number;
    category?: string;
    longitude?: number;
    latitude?: number;
    radius_km?: number;
  }) {
    return await this.SendRequest<NoteDAO[]>({
      method: "get",
      path: "/feed/",
      query: query && Object.keys(query).length > 0 ? query : undefined,
    });
  }

  async fetchNoteById(noteId: string) {
    return await this.SendRequest<NoteDAO>({
      method: "get",
      path: `/${noteId}`,
    });
  }

  async likeNote(noteId: string) {
    return await this.SendRequest<null>({
      method: "post",
      path: `/${noteId}/like`,
    });
  }

  async redeemNote(noteId: string) {
    return await this.SendRequest<RedeemNoteResultDAO>({
      method: "post",
      path: `/${noteId}/redeem`,
    });
  }

  async validateRedeemCode(code: string) {
    return await this.SendRequest<RedeemCodeLookupDAO>({
      method: "get",
      path: "/redeem-codes/validate",
      query: { code },
    });
  }

  async useRedeemCode(code: string) {
    return await this.SendRequest<RedeemCodeLookupDAO>({
      method: "post",
      path: "/redeem-codes/use",
      body: { code } as never,
    });
  }

  async fetchRedeemedCodes(query?: { page?: number; business_id?: string }) {
    return await this.SendRequest<RedeemCodeLookupDAO[]>({
      method: "get",
      path: "/redeem-codes",
      query: query && Object.keys(query).length > 0 ? query : undefined,
    });
  }

  async unlikeNote(noteId: string) {
    return await this.SendRequest<null>({
      method: "delete",
      path: `/${noteId}/like`,
    });
  }

  async shareNote(noteId: string, userIds?: string[]) {
    return await this.SendRequest<null>({
      method: "post",
      path: `/${noteId}/share`,
      body: userIds?.length ? { user_ids: userIds } : undefined,
    });
  }

  async viewNote(noteId: string, dto: ViewTrackingDTO) {
    return await this.SendRequest<null>({
      method: "post",
      path: `/${noteId}/view`,
      body: dto,
    });
  }

  async createNote(dto: UpsertNoteDTO) {
    return await this.SendRequest<NoteDAO>({
      method: "post",
      path: "/",
      body: dto as never,
    });
  }

  async updateNote(noteId: string, dto: UpsertNoteDTO) {
    return await this.SendRequest<NoteDAO>({
      method: "patch",
      path: `/${noteId}`,
      body: dto as never,
    });
  }

  async uploadNoteImage(noteId: string, file: RNFile) {
    return await this.SendUploadRequest<{ id: string; url: string }>({
      path: `/${noteId}/image`,
      buildBody: () => {
        const body = new FormData();
        body.append("image", file as never);
        return body;
      },
    });
  }

  async uploadNoteVideo(noteId: string, file: RNFile) {
    return await this.SendUploadRequest<{ id: string; url: string }>({
      path: `/${noteId}/video`,
      buildBody: () => {
        const body = new FormData();
        body.append("video", file as never);
        return body;
      },
    });
  }

  async deleteNote(noteId: string) {
    return await this.SendRequest<null>({
      method: "delete",
      path: `/${noteId}`,
    });
  }

  async deleteNoteMedia(mediaId: string) {
    return await this.SendRequest<null>({
      method: "delete",
      path: `/media/${mediaId}`,
    });
  }

  async fetchNoteCategories() {
    return await this.SendRequest<NoteCategoryDAO[]>({
      method: "get",
      path: "/categories/",
    });
  }
}

export default new NotesService();
