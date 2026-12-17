import { AppHttpService } from "..";
import type { RNFile, ViewTrackingDTO } from "../types";
import type { ListItemDAO } from "../list-api/types";
import type {
    BusinessItemDAO,
    BusinessMediaDAO,
    searchBusinessDTO,
    UpdateBusinessDTO,
    AddBranchDTO,
    UpdateBranchDTO,
    BusinessViewsStatsDAO,
    BusinessMentionsStatsDAO,
    BusinessMentionWeekdaysDAO,
    BusinessMentionWeekdaysParams,
    BusinessCategoryStatItemDAO,
    BusinessPersonalityColorStatItemDAO,
    BusinessUniqueUsersReachedStatsDAO,
    BusinessTotalListSavesStatsDAO,
    BusinessRedeemsStatsDAO,
    BusinessCampaignResultsDAO,
    BusinessDiscoveryStatsDAO,
    BusinessLocationCompareDAO,
    BusinessCustomerInsightsDAO,
    BusinessDemandInsightsDAO,
    BusinessPerformanceInsightsDAO,
    BusinessInsightsParams,
    BusinessInsightInterpretationDAO,
    OwnedBusinessDAO,
    BusinessWeeklyBriefDAO,
    BusinessMonthlyReportDAO,
    BusinessBriefActionDAO,
    BusinessBriefActionsListDAO,
    StatsDateRangeParams,
    BusinessStatsPageParams,
    BusinessClaimDAO,
    ClaimableBusinessDAO,
    ClaimablePickDAO,
    SearchClaimableDTO,
    SubmitClaimDTO,
    ClaimOtpTargetDTO,
    ClaimOtpVerifyDTO,
    ClaimEmailOtpStartDAO,
    ClaimPhoneOtpStartDAO,
    BusinessTypeDAO,
    ThankYouEligibleDAO,
    ThankYouSendDTO,
    ThankYouSendResultDAO,
    ThankYouRedeemLookupDAO,
    ThankYouReceivedDAO,
    BusinessAlertsDAO,
    BusinessAlertActionDAO,
    AiCreditsDAO,
    AiCreditsDetailDAO,
    SuggestDescriptionDAO,
    CopilotThreadSummaryDAO,
    CopilotThreadDAO,
    CopilotMessageDAO,
    SendCopilotMessageDTO,
    SendCopilotMessageDAO,
    RenameCopilotThreadDTO,
} from "./types";
import type { NoteDAO } from "../notes-api/types";
import type { UnifiedSearchPersonDAO } from "../search-api/type";

class BusinessService extends AppHttpService{
    constructor(){
        super({
            baseURL:"/businesses"
        })
    }
    async fetchBusiness(){
       return await this.SendRequest<BusinessItemDAO[]>({
        method:"get",
        path:"/"
       })
    }
    async fetchBusinessTypes(){
       return await this.SendRequest<BusinessTypeDAO[]>({
        method:"get",
        path:"/types",
       })
    }
    async searchBusiness(dto: searchBusinessDTO){
       const query: Record<string, unknown> = {};
       if (dto.query) query.query = dto.query;
       if (dto.match) query.match = dto.match;
       if (dto.city) query.city = dto.city;
       if (dto.region) query.region = dto.region;
       if (dto.latitude !== undefined && dto.longitude !== undefined) {
         query.latitude = dto.latitude;
         query.longitude = dto.longitude;
         if (dto.radiusKm !== undefined) query.radius_km = dto.radiusKm;
       }
       if (dto.page !== undefined) query.page = dto.page;
       if (dto.pageSize !== undefined) query.page_size = dto.pageSize;
       return await this.SendRequest<BusinessItemDAO[]>({
        method:"get",
        path:"/",
        query,
       })
    }
    async getBusinessInfo(){
       return await this.SendRequest<BusinessItemDAO>({
        method:"get",
        path:"/info",
       })
    }
    async fetchOwnedBusinesses(){
       return await this.SendRequest<OwnedBusinessDAO[]>({
        method:"get",
        path:"/mine",
       })
    }
    async setPrimaryBusiness(businessId: string){
       return await this.SendRequest<OwnedBusinessDAO[], { business_id: string }>({
        method:"patch",
        path:"/primary",
        body: { business_id: businessId },
       })
    }
    async updateBusiness(dto: UpdateBusinessDTO){
        const formData = new FormData();
        if (dto.name !== undefined) formData.append("name", dto.name);
        if (dto.business_type !== undefined) formData.append("business_type", dto.business_type);
        if (dto.contact_email !== undefined) formData.append("contact_email", dto.contact_email);
        if (dto.phone_number !== undefined) formData.append("phone_number", dto.phone_number);
        if (dto.website !== undefined) formData.append("website", dto.website);
        if (dto.bio !== undefined) formData.append("bio", dto.bio);
        if (dto.profile_details !== undefined) {
          formData.append("profile_details", JSON.stringify(dto.profile_details));
        }
        if (dto.social_links !== undefined) {
          formData.append("social_links", JSON.stringify(dto.social_links));
        }
        return await this.SendRequest<BusinessItemDAO, FormData>({
            method:"patch",
            path:"/update-business",
            body: formData,
        })
    }
    async addBranch(dto: AddBranchDTO) {
        return await this.SendRequest<BusinessItemDAO, AddBranchDTO>({
            method: "post",
            path: "/add-branch",
            body: dto,
        });
    }
    async updateBranch(dto: UpdateBranchDTO) {
        const formData = new FormData();
        if (dto.name !== undefined) formData.append("name", dto.name);
        if (dto.location !== undefined) {
          formData.append("location[street_address]", dto.location.street_address);
          formData.append("location[postal_code]", dto.location.postal_code);
          formData.append("location[city]", dto.location.city);
          formData.append("location[region]", dto.location.region ?? "");
          formData.append("location[country]", dto.location.country);
          if (dto.location.latitude != null) {
            formData.append("location[latitude]", String(dto.location.latitude));
          }
          if (dto.location.longitude != null) {
            formData.append("location[longitude]", String(dto.location.longitude));
          }
        }
        if (dto.opening_hours !== undefined) {
          formData.append("opening_hours", JSON.stringify(dto.opening_hours));
        }
        return await this.SendRequest<BusinessItemDAO, FormData>({
            method: "patch",
            path: `/branches/${dto.id}/update`,
            body: formData,
        });
    }
    async uploadLogo(file: RNFile) {
        return await this.SendUploadRequest<BusinessItemDAO>({
            path: "/logo",
            buildBody: () => {
                const formData = new FormData();
                formData.append("logo", file as never);
                return formData;
            },
        });
    }
    async deleteLogo() {
        return await this.SendRequest<BusinessItemDAO>({
            method: "delete",
            path: "/logo",
        });
    }
    async uploadBusinessMedia(file: RNFile, title?: string) {
        return await this.SendUploadRequest<BusinessMediaDAO>({
            path: "/media",
            buildBody: () => {
                const formData = new FormData();
                formData.append("file", file as never);
                if (title?.trim()) {
                    formData.append("title", title.trim());
                }
                return formData;
            },
        });
    }
    async deleteBusinessMedia(mediaId: string) {
        return await this.SendRequest({
            method: "delete",
            path: `/media/${mediaId}`,
        });
    }
    async deleteBranch(branchId: string) {
        return await this.SendRequest<BusinessItemDAO>({
            method: "delete",
            path: `/branches/${branchId}`,
        });
    }
    async shareBusiness(businessId: string, userIds: string[]) {
      return await this.SendRequest({
        method: "post",
        path: `/${businessId}/share`,
        body: { user_ids: userIds },
      });
    }
    async getBusinessById(businessId: string) {
        return await this.SendRequest<BusinessItemDAO>({
            method: "get",
            path: `/${businessId}`,
        });
    }
    async followBusiness(businessId: string) {
        return await this.SendRequest({
            method: "post",
            path: `/${businessId}/follow`,
        });
    }
    async unfollowBusiness(businessId: string) {
        return await this.SendRequest({
            method: "delete",
            path: `/${businessId}/follow`,
        });
    }
    async likeBusiness(businessId: string) {
        return await this.SendRequest<{ is_liked: boolean }>({
            method: "post",
            path: `/${businessId}/like`,
        });
    }
    async unlikeBusiness(businessId: string) {
        return await this.SendRequest<{ is_liked: boolean }>({
            method: "delete",
            path: `/${businessId}/like`,
        });
    }
    async saveBusiness(businessId: string) {
        return await this.SendRequest<{ is_saved: boolean }>({
            method: "post",
            path: `/${businessId}/save`,
        });
    }
    async unsaveBusiness(businessId: string) {
        return await this.SendRequest<{ is_saved: boolean }>({
            method: "delete",
            path: `/${businessId}/save`,
        });
    }
    async fetchSavedBusinesses(page = 1) {
        return await this.SendRequest<BusinessItemDAO[]>({
            method: "get",
            path: "/saved",
            query: { page },
        });
    }
    async fetchBusinessNotes(businessId: string) {
        return await this.SendRequest<NoteDAO[]>({
            method: "get",
            path: `/${businessId}/notes`,
        });
    }
    async recordView(businessId: string, dto: ViewTrackingDTO) {
        return await this.SendRequest({
            method: "post",
            path: `/${businessId}/view`,
            body: dto,
        });
    }
    async getViewsStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessViewsStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/views`,
            query: params,
        });
    }
    async getMentionsStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessMentionsStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/mentions`,
            query: params,
        });
    }
    async getMentionWeekdays(businessId: string, params?: BusinessMentionWeekdaysParams) {
        return await this.SendRequest<BusinessMentionWeekdaysDAO, Record<string, unknown>, BusinessMentionWeekdaysParams>({
            method: "get",
            path: `/${businessId}/stats/mention-weekdays`,
            query: params,
        });
    }
    async getCategoriesStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessCategoryStatItemDAO[], Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/categories`,
            query: params,
        });
    }
    async getListsStats(businessId: string, params?: BusinessStatsPageParams) {
        return await this.SendRequest<ListItemDAO[], Record<string, unknown>, BusinessStatsPageParams>({
            method: "get",
            path: `/${businessId}/stats/lists`,
            query: params,
        });
    }
    async getViewersStats(businessId: string, params?: BusinessStatsPageParams) {
        return await this.SendRequest<UnifiedSearchPersonDAO[], Record<string, unknown>, BusinessStatsPageParams>({
            method: "get",
            path: `/${businessId}/stats/viewers`,
            query: params,
        });
    }
    async getSaversStats(businessId: string, params?: BusinessStatsPageParams) {
        return await this.SendRequest<UnifiedSearchPersonDAO[], Record<string, unknown>, BusinessStatsPageParams>({
            method: "get",
            path: `/${businessId}/stats/savers`,
            query: params,
        });
    }
    async getRedeemersStats(businessId: string, params?: BusinessStatsPageParams) {
        return await this.SendRequest<UnifiedSearchPersonDAO[], Record<string, unknown>, BusinessStatsPageParams>({
            method: "get",
            path: `/${businessId}/stats/redeemers`,
            query: params,
        });
    }
    async getPersonalityColorStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessPersonalityColorStatItemDAO[], Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/personality-colors`,
            query: params,
        });
    }
    async getUniqueUsersReachedStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessUniqueUsersReachedStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/unique-users-reached`,
            query: params,
        });
    }
    async getTotalListSavesStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessTotalListSavesStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/total-list-saves`,
            query: params,
        });
    }
    async getRedeemStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessRedeemsStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/redeems`,
            query: params,
        });
    }
    async getCampaignResults(businessId: string) {
        return await this.SendRequest<BusinessCampaignResultsDAO>({
            method: "get",
            path: `/${businessId}/stats/campaign-results`,
        });
    }
    async getDiscoveryStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessDiscoveryStatsDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/discovery`,
            query: params,
        });
    }
    async getLocationCompareStats(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessLocationCompareDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/stats/locations`,
            query: params,
        });
    }
    async getCustomersInsights(businessId: string, params?: BusinessInsightsParams) {
        return await this.SendRequest<BusinessCustomerInsightsDAO, Record<string, unknown>, BusinessInsightsParams>({
            method: "get",
            path: `/${businessId}/insights/customers/`,
            query: params,
        });
    }
    async getDemandInsights(businessId: string, params?: BusinessInsightsParams) {
        return await this.SendRequest<BusinessDemandInsightsDAO, Record<string, unknown>, BusinessInsightsParams>({
            method: "get",
            path: `/${businessId}/insights/demand/`,
            query: params,
        });
    }
    async getPerformanceInsights(businessId: string, params?: BusinessInsightsParams) {
        return await this.SendRequest<BusinessPerformanceInsightsDAO, Record<string, unknown>, BusinessInsightsParams>({
            method: "get",
            path: `/${businessId}/insights/performance/`,
            query: params,
        });
    }
    async getCustomersInsightsDetail(businessId: string, params?: BusinessInsightsParams) {
        return await this.getCustomersInsights(businessId, { ...params, detail: true });
    }
    async getDemandInsightsDetail(businessId: string, params?: BusinessInsightsParams) {
        return await this.getDemandInsights(businessId, { ...params, detail: true });
    }
    async getPerformanceInsightsDetail(businessId: string, params?: BusinessInsightsParams) {
        return await this.getPerformanceInsights(businessId, { ...params, detail: true });
    }

    async submitBusinessClaim(dto: SubmitClaimDTO) {
        const formData = new FormData();
        formData.append("verification_method", dto.verification_method ?? "document");
        formData.append("work_email", dto.work_email);
        formData.append("proof_of_ownership", dto.proof_of_ownership as never);
        if (dto.phone_number) formData.append("phone_number", dto.phone_number);

        if (dto.business) formData.append("business", dto.business);
        if (dto.list_item) formData.append("list_item", dto.list_item);
        if (dto.source) formData.append("source", dto.source);
        if (dto.proposed_name) formData.append("proposed_name", dto.proposed_name);
        if (dto.proposed_business_type) {
            formData.append("proposed_business_type", dto.proposed_business_type);
        }
        if (dto.proposed_website) {
            formData.append("proposed_website", dto.proposed_website);
        }
        if (dto.proposed_location) {
            const loc = dto.proposed_location;
            if (loc.street_address != null) {
                formData.append("proposed_location[street_address]", loc.street_address);
            }
            if (loc.postal_code != null) {
                formData.append("proposed_location[postal_code]", loc.postal_code);
            }
            formData.append("proposed_location[city]", loc.city);
            formData.append("proposed_location[region]", loc.region);
            formData.append("proposed_location[country]", loc.country);
            formData.append("proposed_location[latitude]", String(loc.latitude));
            formData.append("proposed_location[longitude]", String(loc.longitude));
        }

        return await this.SendRequest<BusinessClaimDAO, FormData>({
            method: "post",
            path: "/claim-business",
            body: formData,
        });
    }

    async startClaimEmailOtp(dto: ClaimOtpTargetDTO) {
        return await this.SendRequest<ClaimEmailOtpStartDAO, ClaimOtpTargetDTO>({
            method: "post",
            path: "/claim-business/start-email-otp",
            body: dto,
        });
    }

    async verifyClaimEmailOtp(dto: ClaimOtpVerifyDTO) {
        return await this.SendRequest<BusinessClaimDAO, ClaimOtpVerifyDTO>({
            method: "post",
            path: "/claim-business/verify-email-otp",
            body: dto,
        });
    }

    async startClaimPhoneOtp(dto: ClaimOtpTargetDTO) {
        return await this.SendRequest<ClaimPhoneOtpStartDAO, ClaimOtpTargetDTO>({
            method: "post",
            path: "/claim-business/start-phone-otp",
            body: dto,
        });
    }

    async verifyClaimPhoneOtp(dto: ClaimOtpVerifyDTO) {
        return await this.SendRequest<BusinessClaimDAO, ClaimOtpVerifyDTO>({
            method: "post",
            path: "/claim-business/verify-phone-otp",
            body: dto,
        });
    }

    async fetchMyBusinessClaims() {
        return await this.SendRequest<BusinessClaimDAO[]>({
            method: "get",
            path: "/claims/mine",
        });
    }

    async searchClaimableBusinesses(dto: SearchClaimableDTO = {}) {
        const query: Record<string, unknown> = {};
        if (dto.query) query.query = dto.query;
        if (dto.page !== undefined) query.page = dto.page;
        return await this.SendRequest<ClaimableBusinessDAO[]>({
            method: "get",
            path: "/claimable",
            query,
        });
    }

    async searchClaimablePicks(dto: SearchClaimableDTO = {}) {
        const query: Record<string, unknown> = {};
        if (dto.query) query.query = dto.query;
        if (dto.page !== undefined) query.page = dto.page;
        return await this.SendRequest<ClaimablePickDAO[]>({
            method: "get",
            path: "/claimable-picks",
            query,
        });
    }

    async getThankYouEligible(query?: { page?: number }) {
        return await this.SendRequest<ThankYouEligibleDAO>({
            method: "get",
            path: "/thank-you/eligible",
            query: query && Object.keys(query).length > 0 ? query : undefined,
        });
    }

    async sendThankYouRewards(dto: ThankYouSendDTO) {
        return await this.SendRequest<ThankYouSendResultDAO, ThankYouSendDTO>({
            method: "post",
            path: "/thank-you/send",
            body: dto,
        });
    }

    async validateThankYouRedeemCode(code: string) {
        return await this.SendRequest<ThankYouRedeemLookupDAO>({
            method: "get",
            path: "/thank-you/redeem-codes/validate",
            query: { code },
        });
    }

    async useThankYouRedeemCode(code: string) {
        return await this.SendRequest<ThankYouRedeemLookupDAO>({
            method: "post",
            path: "/thank-you/redeem-codes/use",
            body: { code } as never,
        });
    }

    async fetchThankYouRedeemedCodes(query?: {
        page?: number;
        business_id?: string;
    }) {
        return await this.SendRequest<ThankYouRedeemLookupDAO[]>({
            method: "get",
            path: "/thank-you/redeem-codes",
            query: query && Object.keys(query).length > 0 ? query : undefined,
        });
    }

    async fetchThankYouReceived() {
        return await this.SendRequest<ThankYouReceivedDAO[]>({
            method: "get",
            path: "/thank-you/received",
        });
    }

    async getInsightInterpretation(businessId: string, range: StatsDateRangeParams) {
        return await this.SendRequest<BusinessInsightInterpretationDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/insights/interpretation/`,
            query: range,
        });
    }

    async getAlerts(businessId: string) {
        return await this.SendRequest<BusinessAlertsDAO>({
            method: "get",
            path: `/${businessId}/alerts/`,
        });
    }

    async markAlertRead(businessId: string, alertId: string) {
        return await this.SendRequest<BusinessAlertActionDAO>({
            method: "post",
            path: `/${businessId}/alerts/${alertId}/read/`,
        });
    }

    async dismissAlert(businessId: string, alertId: string) {
        return await this.SendRequest<BusinessAlertActionDAO>({
            method: "post",
            path: `/${businessId}/alerts/${alertId}/dismiss/`,
        });
    }

    // -----------------------------------------------------------------------
    // Branch-scoped reads (AI credits + Copilot). Unlike the business-scoped
    // methods above, these take `(businessId, branchId, ...)` and call
    // `/<businessId>/branches/<branchId>/...` with trailing slashes: credits
    // and conversations belong to one paid branch, never the whole business.
    // Failures resolve as `{ error: { message, statusCode } }` (403/404/409/
    // 429/503 reach callers through `error.statusCode`); nothing throws.
    // -----------------------------------------------------------------------

    async getAiCredits(businessId: string, branchId: string) {
        return await this.SendRequest<AiCreditsDAO>({
            method: "get",
            path: `/${businessId}/branches/${branchId}/ai-credits/`,
        });
    }

    async getAiCreditsDetail(businessId: string, branchId: string) {
        return await this.SendRequest<AiCreditsDetailDAO, unknown, { detail: number }>({
            method: "get",
            path: `/${businessId}/branches/${branchId}/ai-credits/`,
            query: { detail: 1 },
        });
    }

    async suggestBusinessDescription(businessId: string, branchId: string) {
        return await this.SendRequest<SuggestDescriptionDAO>({
            method: "post",
            path: `/${businessId}/branches/${branchId}/suggest-description/`,
        });
    }

    async getCopilotThreads(businessId: string, branchId: string, page = 1) {
        return await this.SendRequest<CopilotThreadSummaryDAO[], unknown, { page: number }>({
            method: "get",
            path: `/${businessId}/branches/${branchId}/copilot/threads/`,
            query: { page },
        });
    }

    async getCopilotThread(
        businessId: string,
        branchId: string,
        threadId: string,
        before?: string,
    ) {
        return await this.SendRequest<CopilotThreadDAO, unknown, { before?: string }>({
            method: "get",
            path: `/${businessId}/branches/${branchId}/copilot/threads/${threadId}/`,
            query: before ? { before } : undefined,
        });
    }

    async renameCopilotThread(
        businessId: string,
        branchId: string,
        threadId: string,
        dto: RenameCopilotThreadDTO,
    ) {
        return await this.SendRequest<CopilotThreadSummaryDAO, RenameCopilotThreadDTO>({
            method: "patch",
            path: `/${businessId}/branches/${branchId}/copilot/threads/${threadId}/`,
            body: dto,
        });
    }

    async deleteCopilotThread(businessId: string, branchId: string, threadId: string) {
        return await this.SendRequest<null>({
            method: "delete",
            path: `/${businessId}/branches/${branchId}/copilot/threads/${threadId}/`,
        });
    }

    async sendCopilotMessage(businessId: string, branchId: string, dto: SendCopilotMessageDTO) {
        return await this.SendRequest<SendCopilotMessageDAO, SendCopilotMessageDTO>({
            method: "post",
            path: `/${businessId}/branches/${branchId}/copilot/messages/`,
            body: dto,
        });
    }

    async getCopilotMessage(businessId: string, branchId: string, messageId: string) {
        return await this.SendRequest<CopilotMessageDAO>({
            method: "get",
            path: `/${businessId}/branches/${branchId}/copilot/messages/${messageId}/`,
        });
    }

    async getWeeklyBrief(businessId: string, params?: StatsDateRangeParams) {
        return await this.SendRequest<BusinessWeeklyBriefDAO, Record<string, unknown>, StatsDateRangeParams>({
            method: "get",
            path: `/${businessId}/brief/weekly/`,
            query: params,
        });
    }
    async getMonthlyReport(businessId: string) {
        return await this.SendRequest<BusinessMonthlyReportDAO>({
            method: "get",
            path: `/${businessId}/brief/monthly/`,
        });
    }
    async startBriefAction(businessId: string, actionId: string) {
        return await this.SendRequest<BusinessBriefActionDAO>({
            method: "post",
            path: `/${businessId}/brief/actions/${actionId}/start/`,
        });
    }
    async completeBriefAction(businessId: string, actionId: string) {
        return await this.SendRequest<BusinessBriefActionDAO>({
            method: "post",
            path: `/${businessId}/brief/actions/${actionId}/done/`,
        });
    }
    async dismissBriefAction(businessId: string, actionId: string) {
        return await this.SendRequest<BusinessBriefActionDAO>({
            method: "post",
            path: `/${businessId}/brief/actions/${actionId}/dismiss/`,
        });
    }
    async listBriefActions(businessId: string, limit = 10) {
        return await this.SendRequest<BusinessBriefActionsListDAO, Record<string, unknown>, { limit: number }>({
            method: "get",
            path: `/${businessId}/brief/actions/`,
            query: { limit },
        });
    }
}


export default new BusinessService()