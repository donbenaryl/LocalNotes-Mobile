import { AppHttpService } from "..";
import type { RNFile, ViewTrackingDTO } from "../types";
import type {
  DowngradeStatusDAO,
  profileItemDAO,
  SharedByMeDAO,
  SharedEntityType,
  SharedWithMeDAO,
  UserProfileData,
  topCreatorItem,
  newCreatorItem,
  searchUserDTO,
  searchUserDAO,
  peopleDiscoverySearchDTO,
  MatchHistogramDAO,
  usernameSearchDTO,
  usernameSearchDAO,
  usernameAvailableDTO,
  usernameAvailableDAO,
  MentionSearchDTO,
  MentionSearchDAO,
  notificationDTO,
  notificationItemDAO,
  updateAccountDTO,
  completeOnboardingDTO,
  PrivacySettingsDAO,
  UpdatePrivacySettingsDTO,
  NotificationSettingsDAO,
  UpdateNotificationSettingsDTO,
  RegisterNotificationTokenDTO,
  ReportUserDTO,
  BlockedAccountDAO,
  FollowListUserDAO,
  PhoneSendCodeDTO,
  PhoneSendCodeDAO,
  PhoneVerifyDTO,
  ContactsMatchDTO,
  ContactMatchPersonDAO,
  DeleteAccountDTO,
} from "./types";
import type { UnifiedSearchPersonDAO } from "../search-api/type";

class AccountService extends AppHttpService {
  constructor() {
    super({
      baseURL: "/accounts",
    });
  }
  async fetchUser() {
    return await this.SendRequest<profileItemDAO>({
      method: "get",
      path: "/profile",
    });
  }
  async deleteAccount(dto: DeleteAccountDTO) {
    return await this.SendRequest<null, DeleteAccountDTO>({
      method: "delete",
      path: "/delete-account",
      body: dto,
    });
  }
  async getDowngradeStatus() {
    return await this.SendRequest<DowngradeStatusDAO>({
      method: "get",
      path: "/downgrade-to-individual",
    });
  }
  async downgradeToIndividual(dto: { password?: string }) {
    return await this.SendRequest<DowngradeStatusDAO, { password?: string }>({
      method: "post",
      path: "/downgrade-to-individual",
      body: dto,
    });
  }
  async withdrawDowngrade() {
    return await this.SendRequest<DowngradeStatusDAO>({
      method: "delete",
      path: "/downgrade-to-individual",
    });
  }
  async completeOnboarding(dto: completeOnboardingDTO) {
    return await this.SendRequest<profileItemDAO>({
      method: "patch",
      path: "/onboarding",
      body: dto,
    });
  }
  async fetchOtherUser(userId: string) {
    return await this.SendRequest<profileItemDAO>({
      method: "get",
      path: `/${userId}/profile`,
    });
  }
  async creatPersonalityProfile(dto: any) {
    return await this.SendRequest<UserProfileData>({
      method: "post",
      path: `/personality-profile`,
      body: dto,
    });
  }
    async createWaitlist(dto: any) {
    return await this.SendRequest({
      method: "post",
      path: `/waitlist`,
      body: dto,
    });
  }
  async getPersonalityProfile() {
    return await this.SendRequest<UserProfileData>({
      method: "get",
      path: `/personality-profile`,
      
    });
  }
  async fetchTopCreators(dto: { account_type: string; limit?: number }) {
    return await this.SendRequest<topCreatorItem[]>({
      method: "get",
      path: `/top-creators`,
      query: dto,
    });
  }
  async fetchNewCreators() {
    return await this.SendRequest<newCreatorItem[]>({
      method: "get",
      path: `/new-creators`,
    });
  }
  async followUser(userId: string) {
    return await this.SendRequest({
      method: "post",
      path: `/${userId}/follow`,
    });
  }
  async shareProfile(userId: string, userIds: string[]) {
    return await this.SendRequest({
      method: "post",
      path: `/${userId}/share`,
      body: { user_ids: userIds },
    });
  }
  async fetchSharedByMe() {
    return await this.SendRequest<SharedByMeDAO>({
      method: "get",
      path: "/shared-by-me",
    });
  }
  async fetchSharedWithMe() {
    return await this.SendRequest<SharedWithMeDAO>({
      method: "get",
      path: "/shared-with-me",
    });
  }
  async dismissSharedWithMe(entityType: SharedEntityType, entityId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/shared-with-me/${entityType}/${entityId}`,
    });
  }
  async getNotification(dto:notificationDTO) {
    return await this.SendRequest<notificationItemDAO[]>({
      method: "get",
      path: "/notifications",
      query:dto,
    });
  }
  async getNotificationCount() {
    return await this.SendRequest({
      method: "get",
      path: "/notifications/count",
    });
  }
  async markAllNotificationsAsRead() {
    return await this.SendRequest({
      method: "post",
      path: "/notifications",
    });
  }
  async markNotificationAsRead(id: string) {
    return await this.SendRequest<notificationItemDAO>({
      method: "patch",
      path: `/notifications/${id}`,
    });
  }
    async updateAccount(dto: updateAccountDTO) {
    return await this.SendRequest<profileItemDAO>({
      method: "patch",
      path: "/profile",
      body: dto
    });
  }
  async updateAccountImage(file: RNFile) {
    return await this.SendUploadRequest<profileItemDAO>({
      method: "patch",
      path: "/profile-image",
      buildBody: () => {
        const formData = new FormData();
        formData.append("profile_image", file as never);
        return formData;
      },
    });
  }
  async searchUser(dto: searchUserDTO) {
    return await this.SendRequest<searchUserDAO[]>({
      method: "get",
      path: "/search",
      query: dto,
    });
  }
  async searchPeople(dto: peopleDiscoverySearchDTO) {
    const query: Record<string, unknown> = { scope: "all" };
    if (dto.query) query.query = dto.query;
    if (dto.matchMin !== undefined) query.match_min = dto.matchMin;
    if (dto.matchMax !== undefined) query.match_max = dto.matchMax;
    if (dto.personalitySides?.length) query.personality_sides = dto.personalitySides.join(",");
    if (dto.limit !== undefined) query.limit = dto.limit;
    if (dto.offset !== undefined) query.offset = dto.offset;
    if (dto.city) query.city = dto.city;
    if (dto.region) query.region = dto.region;
    if (dto.latitude !== undefined && dto.longitude !== undefined) {
      query.latitude = dto.latitude;
      query.longitude = dto.longitude;
      if (dto.radiusKm !== undefined) query.radius_km = dto.radiusKm;
    }
    if (dto.sortBy) query.sort_by = dto.sortBy;
    if (dto.sortOrder) query.sort_order = dto.sortOrder;
    if (dto.followingOnly) query.following_only = "true";

    return await this.SendRequest<UnifiedSearchPersonDAO[]>({
      method: "get",
      path: "/search",
      query,
    });
  }

  async fetchPeopleMatchHistogram(
    dto: Omit<peopleDiscoverySearchDTO, "matchMin" | "matchMax" | "limit">,
  ) {
    const query: Record<string, unknown> = {};
    if (dto.query) query.query = dto.query;
    if (dto.personalitySides?.length) query.personality_sides = dto.personalitySides.join(",");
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
      query: Object.keys(query).length > 0 ? query : undefined,
    });
  }

  async searchByUsername(dto: usernameSearchDTO) {
    return await this.SendRequest<usernameSearchDAO>({
      method: "get",
      path: "/username-search",
      query: { username: dto.username },
    });
  }
  async checkUsernameAvailable(dto: usernameAvailableDTO) {
    return await this.SendRequest<usernameAvailableDAO>({
      method: "get",
      path: "/username-available",
      query: { username: dto.username },
    });
  }
  async searchMentions(dto: MentionSearchDTO) {
    return await this.SendRequest<MentionSearchDAO>({
      method: "get",
      path: "/mention-search",
      query: { q: dto.q },
    });
  }
  async unfollowUser(userId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/${userId}/follow`,
    });
  }
  async fetchFollowers(userId: string, page = 1, pageSize = 20) {
    return await this.SendRequest<FollowListUserDAO[]>({
      method: "get",
      path: `/${userId}/followers`,
      query: { page, page_size: pageSize },
    });
  }
  async fetchFollowing(userId: string, page = 1, pageSize = 20) {
    return await this.SendRequest<FollowListUserDAO[]>({
      method: "get",
      path: `/${userId}/following`,
      query: { page, page_size: pageSize },
    });
  }
  async blockUser(userId: string) {
    return await this.SendRequest({
      method: "post",
      path: `/${userId}/block`,
    });
  }
  async unblockUser(userId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/${userId}/block`,
    });
  }
  async fetchBlockedUsers() {
    return await this.SendRequest<BlockedAccountDAO[]>({
      method: "get",
      path: "/blocks",
    });
  }
  async muteUser(userId: string) {
    return await this.SendRequest({
      method: "post",
      path: `/${userId}/mute`,
    });
  }
  async unmuteUser(userId: string) {
    return await this.SendRequest({
      method: "delete",
      path: `/${userId}/mute`,
    });
  }
  async fetchMutedUsers() {
    return await this.SendRequest<BlockedAccountDAO[]>({
      method: "get",
      path: "/mutes",
    });
  }
  async reportUser(userId: string, dto: ReportUserDTO) {
    return await this.SendRequest({
      method: "post",
      path: `/${userId}/report`,
      body: dto,
    });
  }
  async getPrivacySettings() {
    return await this.SendRequest<PrivacySettingsDAO>({
      method: "get",
      path: "/privacy-settings",
    });
  }
  async updatePrivacySettings(dto: UpdatePrivacySettingsDTO) {
    return await this.SendRequest<PrivacySettingsDAO>({
      method: "patch",
      path: "/privacy-settings",
      body: dto,
    });
  }
  async getNotificationSettings() {
    return await this.SendRequest<NotificationSettingsDAO>({
      method: "get",
      path: "/notification-settings",
    });
  }
  async updateNotificationSettings(dto: UpdateNotificationSettingsDTO) {
    return await this.SendRequest<NotificationSettingsDAO>({
      method: "patch",
      path: "/notification-settings",
      body: dto,
    });
  }
  async registerNotificationToken(dto: RegisterNotificationTokenDTO) {
    return await this.SendRequest({
      method: "post",
      path: "/notification-token",
      body: dto,
    });
  }
  async sendPhoneCode(dto: PhoneSendCodeDTO) {
    return await this.SendRequest<PhoneSendCodeDAO>({
      method: "post",
      path: "/phone/send-code",
      body: dto,
    });
  }
  async verifyPhoneCode(dto: PhoneVerifyDTO) {
    return await this.SendRequest<profileItemDAO>({
      method: "post",
      path: "/phone/verify",
      body: dto,
    });
  }
  async removePhone() {
    return await this.SendRequest<profileItemDAO>({
      method: "delete",
      path: "/phone",
    });
  }
  async matchContacts(dto: ContactsMatchDTO) {
    return await this.SendRequest<ContactMatchPersonDAO[]>({
      method: "post",
      path: "/contacts/match",
      body: dto,
    });
  }
  async viewProfile(userId: string, dto: ViewTrackingDTO) {
    return await this.SendRequest<null>({
      method: "post",
      path: `/${userId}/view`,
      body: dto,
    });
  }
}

export default new AccountService();
