import type { DisplaySocialNetwork } from "@/utils/socialLinks";
import type { RNFile, ViewOrigin } from "../types";

export type BusinessLocation = {
  street_address: string;
  postal_code: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
};

export type DayHours = {
  open: string | null;
  close: string | null;
};

export type OpeningHours = Partial<
  Record<
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday"
    | "saturday"
    | "sunday",
    DayHours
  >
>;

export type InsightsMembershipStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused';

export type InsightsMembershipDAO = {
  active: boolean;
  status: InsightsMembershipStatus | null;
};

export type BusinessBranchDAO = {
  id: string;
  name: string;
  location: BusinessLocation;
  opening_hours?: OpeningHours;
  /** Only on owned-business (`/mine`) payloads; absent means not a paid member. */
  insights_membership?: InsightsMembershipDAO;
};
export type BusinessMediaType = "image" | "pdf";

export type BusinessMediaDAO = {
  id: string;
  url: string;
  media_type: BusinessMediaType;
  title: string;
  sort_order: number;
  created_at?: string;
};

export type BusinessItemDAO = {
  id: string;
  name: string;
  /** Present on some API payloads; search uses `branches[].location` instead. */
  location?: BusinessLocation;
  status: string;
  business_type: string;
  contact_email: string;
  phone_number: string;
  website?: string;
  logo: string;
  bio?: string;
  branches: BusinessBranchDAO[];
  /** Public gallery images and menu/document PDFs. */
  media?: BusinessMediaDAO[];
  is_followed?: boolean;
  is_liked?: boolean;
  list_count: number;
  share_count?: number;
  follower_count?: number;
  like_count?: number;
  /** Primary owner account id for About/By authorship on the business page. */
  owner_account_id?: string | null;
  /** Answers to the business type's requirements, keyed by requirement key. */
  profile_details?: ProfileDetails;
  /** Social profile URLs for the whole business (not per branch), keyed by network. */
  social_links?: Partial<Record<DisplaySocialNetwork, string>>;
};

export type ProfileDetails = Record<string, string>;

export type BusinessDAO= {
    data:BusinessItemDAO[]
    message: string;
    pagination: {
        next: number | null;
        page: number;
        total: number;
    };
    success: boolean;
}

export interface searchBusinessDTO{
  query?:string;
  city?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  /** Keyword/name-only matching for autocomplete; skips semantic vector hits. */
  match?: "name";
  page?: number;
  pageSize?: number;
}

export interface UpdateBusinessDTO {
  name?: string;
  business_type?: string;
  contact_email?: string;
  phone_number?: string;
  website?: string;
  bio?: string;
  /** Merged server-side; an empty string clears that key. */
  profile_details?: ProfileDetails;
  /** Replaces the stored links; empty values are dropped. */
  social_links?: Partial<Record<DisplaySocialNetwork, string>>;
}

export type BusinessTypeRequirementDAO = {
  key: string;
  label: string;
  help_text: string;
};

export type BusinessTypeDAO = {
  id: string;
  name: string;
  requirements?: BusinessTypeRequirementDAO[];
};

export interface AddBranchDTO {
  name: string;
  location: BusinessLocation;
  opening_hours?: OpeningHours;
}

export interface UpdateBranchDTO {
  id: string;
  name?: string;
  location?: BusinessLocation;
  opening_hours?: OpeningHours;
}

export type BusinessViewsStatsDAO = {
  total_views: number;
};

export type BusinessMentionsStatsDAO = {
  total_mentions: number;
};

export type BusinessMentionWeekdaysDAO = {
  /** IANA zone the weekdays are bucketed in; null when the branch has none. */
  timezone: string | null;
  window_days: number;
  min_mentions: number;
  /** Weekdays with at least `min_mentions` picks, Monday first. */
  mentioned_days: { day: keyof OpeningHours; mentions: number }[];
};

export type BusinessMentionWeekdaysParams = {
  branch_id?: string;
};

export type BusinessCategoryStatItemDAO = {
  category_id: string;
  category_name: string;
  list_count: number;
};

export type BusinessPersonalityColorStatItemDAO = {
  color: string;
  color_name: string;
  user_count: number;
  percentage: number;
};

export type BusinessListStatItemDAO = {
  id: string;
  name: string;
  status: string;
  privacy: string;
  created_at: string;
  followers_count: number;
  profile_image_url: string | null;
  first_name: string;
  last_name: string;
  user_name: string;
};

export type BusinessUniqueUsersReachedStatsDAO = {
  unique_users_reached: number;
};

export type BusinessTotalListSavesStatsDAO = {
  total_list_saves: number;
  total_pick_favorites: number;
  total_saves: number;
};

export type BusinessRedeemsStatsDAO = {
  total_offer_redeems: number;
  total_thank_you_redeems: number;
  total_redeems: number;
};

export type CampaignResultsItemDAO = {
  note_id: string;
  name: string;
  status: "active" | "ended";
  ended_at: string | null;
  expires_at: string | null;
  currency: string;
  spend_cents: number;
  redeemed: number;
  sales_cents: number | null;
  roas: number | null;
  description: string;
  expire_after: string | null;
  is_redeemable: boolean;
};

export type CampaignResultsInsightHeadlineKey =
  | "better"
  | "worse"
  | "similar"
  | "single"
  | "none";

export type CampaignResultsInsightDAO = {
  status: "ready" | "insufficient";
  headline_key: CampaignResultsInsightHeadlineKey;
  ratio: number | null;
  current_redeemed_per_dollar: number | null;
  previous_redeemed_per_dollar: number | null;
};

export type BusinessCampaignResultsDAO = {
  campaign: CampaignResultsItemDAO | null;
  previous: CampaignResultsItemDAO | null;
  insight: CampaignResultsInsightDAO;
};

export type BusinessDiscoveryStatsDAO = {
  search: number;
  lists: number;
  picks: number;
  discover: number;
};

export type BusinessLocationCompareItemDAO = {
  branch_id: string;
  name: string;
  is_default: boolean;
  mentions: number;
  pick_favorites: number;
};

export type BusinessLocationCompareDAO = {
  locations: BusinessLocationCompareItemDAO[];
};

export type BusinessInsightsTab = "customers" | "demand" | "performance";

export type BusinessInsightsWindow = "7d" | "30d" | "90d";

export type BusinessInsightStatus = "ready" | "building" | "insufficient_data";

type BusinessInsightsTabDAO = {
  status: BusinessInsightStatus;
  /** Oldest `computed_at` across the tab's sections; null while building. */
  computed_at: string | null;
  window: BusinessInsightsWindow;
};

/** Sections are null while the tab is building. */
type BusinessInsightSectionDAO<T> = ({ status: BusinessInsightStatus } & T) | null;

export type BusinessKeywordChipDAO = {
  label: string;
  count: number;
  hot: boolean;
};

export type BusinessPersonalityInsightRowDAO = {
  color: string;
  color_name: string;
  percentage: number;
};

export type BusinessDifferentiatorChipDAO = {
  label: string;
  lift: number;
};

export type BusinessCustomerInsightsDAO = BusinessInsightsTabDAO & {
  customer_keywords: BusinessInsightSectionDAO<{
    chips: BusinessKeywordChipDAO[];
    savers_count: number;
    notes_count: number;
  }>;
  customer_personality: BusinessInsightSectionDAO<{
    rows: BusinessPersonalityInsightRowDAO[];
    cohort_size: number;
    top_area: string | null;
    /** Paid businesses only; the key is absent for free members and insufficient data. */
    insight_note?: string | null;
  }>;
  customer_differentiators: BusinessInsightSectionDAO<{
    chips: BusinessDifferentiatorChipDAO[];
    peer_count: number;
    peer_label?: string;
    /** Paid businesses only; the key is absent for free members and insufficient data. */
    insight_note?: string | null;
  }>;
  /** Only with `detail=1`; null while building. */
  customer_detail?: BusinessCustomerDetailDAO | null;
};

export type BusinessDemandTopicSource = "smart_pick" | "search";

export type BusinessDemandTopicRowDAO = {
  query: string;
  volume: number;
  delta_pct: number | null;
  source: BusinessDemandTopicSource;
};

export type BusinessPeakHourRangeDAO = {
  start_hour: number;
  end_hour: number;
  views: number;
};

export type BusinessDemandInsightsDAO = BusinessInsightsTabDAO & {
  demand_topics: BusinessInsightSectionDAO<{
    rows: BusinessDemandTopicRowDAO[];
    source: "smart_pick" | "smart_pick+search";
    period_label: string;
    opportunity: { query: string; delta_pct: number | null } | null;
  }>;
  demand_peak_hours: BusinessInsightSectionDAO<{
    /** IANA zone the histogram is bucketed in; absent when insufficient. */
    timezone?: string;
    /** 24 hourly view counts when ready, empty otherwise. */
    histogram: number[];
    strongest: BusinessPeakHourRangeDAO | null;
    quietest: BusinessPeakHourRangeDAO | null;
    reason?: "no_timezone" | "small_cohort";
  }>;
  /** Only with `detail=1`; null while building. */
  demand_detail?: BusinessDemandDetailDAO | null;
};

export type BusinessPerformanceMetricKey = "audience_fit" | "views" | "saves" | "follows";

export type BusinessPerformanceRowDAO = {
  key: BusinessPerformanceMetricKey;
  value: number;
  peer_avg: number | null;
  delta: number | null;
  percentile: number | null;
};

export type BusinessPerformanceInsightsDAO = BusinessInsightsTabDAO & {
  performance_summary: BusinessInsightSectionDAO<{
    rows: BusinessPerformanceRowDAO[];
    peer_count: number;
    peer_label: string | null;
  }>;
  /** Only with `detail=1`; null while building. */
  performance_detail?: BusinessPerformanceDetailDAO | null;
};

type BusinessInsightPartDAO<T> = { status: BusinessInsightStatus } & T;

export type BusinessCustomerDetailPersonalityRowDAO = BusinessPersonalityInsightRowDAO & {
  user_count?: number;
};

export type BusinessCustomerDetailDAO = {
  status: BusinessInsightStatus;
  keywords: BusinessInsightPartDAO<{
    /** One page of the full keyword list. */
    chips: BusinessKeywordChipDAO[];
    savers_count: number;
    notes_count: number;
    page: number;
    page_size: number;
    total: number;
  }>;
  personality: BusinessInsightPartDAO<{
    rows: BusinessCustomerDetailPersonalityRowDAO[];
    cohort_size: number;
    top_area: string | null;
  }>;
  differentiators: BusinessInsightPartDAO<{
    chips: BusinessDifferentiatorChipDAO[];
    peer_count: number;
    peer_label?: string;
  }>;
};

/** One bucket of a topic's trend; `count` is null when under the privacy threshold. */
export type BusinessDemandTrendPointDAO = {
  start: string;
  count: number | null;
};

export type BusinessDemandDetailTopicRowDAO = BusinessDemandTopicRowDAO & {
  trend: BusinessDemandTrendPointDAO[];
};

export type BusinessDemandSourceVolumeDAO = {
  source: BusinessDemandTopicSource;
  volume: number;
};

export type BusinessDemandDetailDAO = {
  status: BusinessInsightStatus;
  topics: BusinessInsightPartDAO<{
    rows: BusinessDemandDetailTopicRowDAO[];
    bucket_days?: number;
  }>;
  sources: BusinessInsightPartDAO<{ rows: BusinessDemandSourceVolumeDAO[] }>;
  heatmap: BusinessInsightPartDAO<{
    /** 7 weekdays (Monday first) x 24 hours; null cells are under the privacy threshold. */
    cells: (number | null)[][];
    timezone?: string | null;
    reason?: "no_timezone" | "small_cohort";
  }>;
};

export type BusinessPerformanceSeriesKey = "views" | "saves" | "follows" | "shares";

export type BusinessPerformanceSeriesPointDAO = {
  start: string;
  value: number;
};

export type BusinessPerformanceDetailMetricDAO = {
  key: BusinessPerformanceSeriesKey;
  value: number;
  delta: number | null;
  peer_avg: number | null;
  percentile: number | null;
};

export type BusinessPeerDistributionDAO = {
  min: number;
  p25: number;
  median: number;
  p75: number;
  max: number;
  count: number;
};

export type BusinessPerformanceDetailDAO = {
  status: BusinessInsightStatus;
  series: Partial<Record<BusinessPerformanceSeriesKey, BusinessPerformanceSeriesPointDAO[]>>;
  series_bucket_days?: number;
  metrics: BusinessPerformanceDetailMetricDAO[];
  /** Null without a peer group of at least 5. */
  peers: Partial<Record<BusinessPerformanceSeriesKey, BusinessPeerDistributionDAO>> | null;
  peer_count?: number;
  peer_label?: string | null;
  audience_fit: BusinessPerformanceRowDAO | null;
};

export type BusinessInsightsParams = {
  window?: BusinessInsightsWindow;
  /** Adds the tab's `<tab>_detail` section to the response. */
  detail?: boolean;
  /** Customers detail only: keyword page (>= 1). */
  page?: number;
  /** Customers detail only: keywords per page (1 to 100). */
  page_size?: number;
};

export type OwnedBusinessDAO = {
  id: string;
  name: string;
  role: string;
  is_primary: boolean;
  location_count: number;
  branches: BusinessBranchDAO[];
};

export type StatsDateRangeParams = {
  date_from?: string;
  date_to?: string;
};

export type ClaimStatus = "Pending" | "Approved" | "Rejected";

export type ClaimSource =
  | "Existing Business"
  | "List Item - Existing Business"
  | "List Item - Unverified";

export type ClaimVerificationMethod = "email" | "phone" | "document";

export type ClaimAccountDAO = {
  id: string;
  name: string;
  email: string;
};

export type UnverifiedBusinessItemDAO = {
  id: string;
  name: string;
};

export type BusinessClaimDAO = {
  id: string;
  source: ClaimSource;
  status: ClaimStatus;
  target_name: string | null;
  business: BusinessItemDAO | null;
  claimant: ClaimAccountDAO | null;
  work_email: string | null;
  phone_number: string | null;
  proof_of_ownership: string | null;
  preview_image: string | null;
  verification_method: ClaimVerificationMethod;
  otp_verified_at: string | null;
  created_at: string;
  rejection_note: string | null;
  handler: ClaimAccountDAO | null;
  list_item_id: string | null;
  proposed_name: string | null;
  proposed_business_type: string | null;
  proposed_website: string | null;
  proposed_location: BusinessLocation | null;
  unverified_business: UnverifiedBusinessItemDAO | null;
  current_owners?: {
    id: string;
    name: string | null;
    email: string | null;
  }[];
};

export type ClaimableBusinessDAO = BusinessItemDAO;

export type ClaimablePickDAO = {
  id: string;
  name: string | null;
  description: string | null;
  business: BusinessItemDAO | null;
  unverified_business: UnverifiedBusinessItemDAO | null;
  images?: { id: string; url: string }[] | null;
  location?: BusinessLocation | null;
};

export type SearchClaimableDTO = {
  query?: string;
  page?: number;
};

export type SubmitClaimDTO = {
  work_email: string;
  proof_of_ownership: RNFile;
  verification_method?: ClaimVerificationMethod;
  phone_number?: string;
  business?: string;
  list_item?: string;
  /** Hint for backend serializer selection; also send list_item for pick claims. */
  source?: ClaimSource | "list_item" | "pick";
  proposed_name?: string;
  proposed_business_type?: string;
  proposed_website?: string;
  proposed_location?: BusinessLocation;
};

export type ClaimOtpTargetDTO = {
  business?: string;
  list_item?: string;
};

export type ClaimOtpVerifyDTO = ClaimOtpTargetDTO & {
  otp_code: string;
};

export type ClaimEmailOtpStartDAO = {
  masked_email: string;
  expires_at: string;
};

export type ClaimPhoneOtpStartDAO = {
  masked_phone: string;
  expires_at: string;
};

export type ThankYouRecipientAction =
  | "pickedYou"
  | "addedToList"
  | "pickedYouMentioned";

export type ThankYouRecipientDAO = {
  id: string;
  name: string;
  action: ThankYouRecipientAction;
  days_ago?: number | null;
  mention?: string | null;
};

export type ThankYouEligibleDAO = {
  count: number;
  recipients: ThankYouRecipientDAO[];
};

export type ThankYouSendDTO = {
  percent: number;
  validity_days: number;
};

export type ThankYouSendResultDAO = {
  sent_count: number;
  percent: number;
  validity_days: number;
};

export type ThankYouRedeemLookupDAO = {
  id: string;
  code: string;
  used_at: string | null;
  percent: number;
  expires_at: string;
  reward_title: string;
  customer: {
    id: string;
    username: string;
    first_name: string;
  };
  kind: "thank_you";
};

export type ThankYouReceivedDAO = {
  id: string;
  code: string;
  percent: number;
  validity_days: number;
  expires_at: string;
  used_at: string | null;
  created_at: string;
  reward_title: string;
  business: {
    id: string;
    name: string;
    logo: string | null;
  };
};

export type BusinessAlertType =
  | "activity_change"
  | "customer_concern"
  | "important_list"
  | "campaign_performance"
  | "profile_incomplete";

export type BusinessAlertDirection = "up" | "down" | "added" | "removed";

export type BusinessAlertSeverity = "info" | "important";

export type BusinessAlertCta =
  | "edit_profile"
  | "create_offer_web"
  | "thank_you"
  | "open_customers"
  | "open_campaign";

/** Numbers and labels only; the backend never stores customer text here. */
export type BusinessAlertParams = {
  metric?: "views" | "saves" | "follows" | "shares";
  delta_pct?: number;
  current?: number;
  baseline?: number;
  /** Concern theme slug (`long_wait`, `price`, ...). */
  term?: string;
  count?: number;
  list_name?: string;
  engagement?: number;
  city?: string;
  campaign?: string;
  score?: number;
  /** Same shape as the mobile profile-health gaps. */
  gaps?: { group: string; missing?: string[] }[];
};

export type BusinessAlertDAO = {
  id: string;
  alert_type: BusinessAlertType;
  direction: BusinessAlertDirection | null;
  severity: BusinessAlertSeverity;
  what_key: string;
  why_key: string;
  action_key: string;
  cta: BusinessAlertCta | null;
  params: BusinessAlertParams;
  created_at: string;
  read_at: string | null;
};

export type BusinessAlertsDAO = {
  unread_count: number;
  alerts: BusinessAlertDAO[];
};

export type BusinessAlertActionDAO = {
  id: string;
  read_at: string | null;
  dismissed_at: string | null;
  unread_count: number;
};

export type InterpretationMetric = "views" | "saves";
export type InterpretationDirection = "up" | "down" | "flat";
/** Named view channels; `other` is never returned by the server. */
export type InterpretationViewOrigin = Exclude<ViewOrigin, "other">;

export type InterpretationMetricTotals = {
  current: number;
  previous: number;
  /** Signed percent change; null when `previous` is 0. */
  delta_pct: number | null;
};

export type InterpretationHighlight = {
  metric: InterpretationMetric;
  direction: InterpretationDirection;
  /** Absolute percent change. */
  delta_pct: number;
};

export type InterpretationDriver =
  | {
      type: "channel";
      key: InterpretationViewOrigin;
      share_pct: number;
      strength: "most" | "largest";
    }
  | { type: "list_added" | "list_removed"; list_id: string; list_name: string }
  | { type: "top_list"; list_id: string; list_name: string; share_pct: number }
  | { type: "pick_favorites"; share_pct: number };

export type BusinessInsightInterpretationDAO = {
  status: "ready" | "insufficient_data";
  reason: "low_volume" | "no_previous" | null;
  kind: "change" | "steady" | null;
  period: {
    date_from: string;
    date_to: string;
    prev_date_from: string;
    prev_date_to: string;
  };
  metrics: Record<InterpretationMetric, InterpretationMetricTotals>;
  headline: (InterpretationHighlight & { direction: "up" | "down" }) | null;
  secondary: InterpretationHighlight | null;
  driver: InterpretationDriver | null;
};

// ---------------------------------------------------------------------------
// AI credits + Business Copilot (branch-scoped; see RPI/business/copilot/plan.md)
// The API never sends money cost or the answering model, so no type here carries them.
// ---------------------------------------------------------------------------

export type AiCreditsPricingDAO = {
  output_weight: number;
  tokens_per_credit: number;
  min_per_answer: number;
  max_per_answer: number;
  monthly_per_branch: number;
};

export type SuggestDescriptionQuotaDAO = {
  used: number;
  cap: number;
  remaining: number;
};

export type AiCreditsDAO = {
  enabled: boolean;
  branch_id: string;
  allowance: number;
  used: number;
  remaining: number;
  percent: number;
  /** UTC date (YYYY-MM-DD) of the first day of the current period. */
  period_start: string;
  /** UTC instant the pool resets (00:00 on the 1st of next month). */
  resets_at: string;
  warn: boolean;
  pricing: AiCreditsPricingDAO;
  /** Monthly hard cap for AI description drafts (feature `suggest_description`). */
  suggest_description?: SuggestDescriptionQuotaDAO;
};

export type SuggestDescriptionDAO = {
  description: string;
  credits_charged: number;
  remaining_credits: number;
  suggestions_used: number;
  suggestions_cap: number;
  suggestions_remaining: number;
  credits: AiCreditsDAO;
};

export type AiCreditsFeatureUsageDAO = {
  feature: string;
  credits: number;
  count: number;
};

export type AiCreditsDailyDAO = { date: string; credits: number };

export type AiCreditsHistoryDAO = {
  period_start: string;
  used: number;
  allowance: number;
};

export type AiCreditsDetailDAO = AiCreditsDAO & {
  used_by_you: number;
  team_size: number;
  /** Credits held by answers still in progress (included in `used`). */
  reserved: number;
  by_feature: AiCreditsFeatureUsageDAO[];
  daily: AiCreditsDailyDAO[];
  history: AiCreditsHistoryDAO[];
};

export type CopilotCostBreakdownDAO = {
  model_calls: number;
  /** Tool `progress_key`s used by the answer, in order. */
  tool_labels: string[];
  prompt_tokens: number;
  completion_tokens: number;
  output_weight: number;
  weighted_tokens: number;
  tokens_per_credit: number;
  raw_credits: number;
  credits_charged: number;
  capped_by: null | "max" | "reserved";
};

export type CopilotSourceKey =
  | "profile"
  | "profile_health"
  | "performance"
  | "metrics"
  | "changes"
  | "view_sources"
  | "customer_keywords"
  | "personality"
  | "differentiators"
  | "demand_topics"
  | "peak_hours"
  | "lists"
  | "notes"
  | "offers"
  | "spotlight"
  | "ads"
  | "smart_pick"
  | "alerts";

export type CopilotMessageRole = "user" | "assistant";
export type CopilotMessageStatus = "pending" | "done" | "failed";

export type CopilotMessageDAO = {
  id: string;
  role: CopilotMessageRole;
  status: CopilotMessageStatus;
  /** Current tool `progress_key` while pending, else null. */
  progress: string | null;
  content: string;
  sources: CopilotSourceKey[];
  follow_ups: string[];
  credits_charged: number;
  cost_breakdown: CopilotCostBreakdownDAO | null;
  created_at: string;
};

export type CopilotThreadSummaryDAO = {
  id: string;
  branch_id: string;
  title: string;
  last_message_at: string;
  message_count: number;
  preview: string;
};

export type CopilotThreadDAO = {
  id: string;
  branch_id: string;
  title: string;
  /** Oldest first, at most 50. */
  messages: CopilotMessageDAO[];
  has_more: boolean;
};

export type SendCopilotMessageDTO = {
  thread_id?: string | null;
  message: string;
};

export type SendCopilotMessageDAO = {
  thread: CopilotThreadSummaryDAO;
  user_message: CopilotMessageDAO;
  assistant_message: CopilotMessageDAO;
  credits: AiCreditsDAO;
};

export type RenameCopilotThreadDTO = { title: string };

// ── Weekly business brief (backend: businesses/brief/presenter.py) ──────────

export type ArchetypeSlug =
  | "explorer"
  | "social_connector"
  | "relaxed_local"
  | "social_explorer"
  | "adventurer"
  | "tastemaker"
  | "balanced";

export type BusinessBriefStatus = "insight" | "quiet" | "insufficient_data" | "building";

export type BusinessBriefInsightKey =
  | "archetype_affinity"
  | "untapped_match"
  | "audience_alignment"
  | "discovery_conversion_gap"
  | "discovery_quality_up"
  | "list_recommendations"
  | "rising_term"
  | "campaign_results"
  | "visibility_change";

export type BusinessBriefDirection = "up" | "down";
export type BusinessBriefConfidence = "high" | "medium";

export type BusinessBriefActionKey =
  | "fill_profile_gaps"
  | "add_shared_interest_tags"
  | "feature_group_interests"
  | "thank_recommenders"
  | "feature_term"
  | "extend_campaign"
  | "refresh_offer";

export type BusinessBriefActionStatus =
  | "suggested"
  | "started"
  | "completed"
  | "measured"
  | "dismissed"
  | "expired";

export type BusinessBriefCta =
  | "edit_profile"
  | "create_offer_web"
  | "thank_you"
  | "open_customers"
  | "open_campaign";

export type BusinessBriefVerdict = "improved" | "no_change" | "declined" | "inconclusive";

export type BusinessBriefEffort = "low" | "medium";

export type BusinessBriefEvidenceRowDAO = {
  metric: string;
  kind: "count" | "rate";
  current: number | null;
  baseline: number | null;
  n: number;
  /** Archetype slug or tag label the row is scoped to. */
  scope?: string;
};

export type BusinessBriefInsightDAO = {
  key: BusinessBriefInsightKey;
  direction: BusinessBriefDirection | null;
  confidence: BusinessBriefConfidence | null;
  /** Aggregates only: archetype slug, rates, counts, tag labels. Shape varies by key. */
  params: Record<string, unknown> & { already_tracking?: boolean };
  evidence_rows: BusinessBriefEvidenceRowDAO[];
};

/** The suggested action (also the body returned by the start/done/dismiss POSTs). */
export type BusinessBriefActionDAO = {
  id: string;
  key: BusinessBriefActionKey;
  status: BusinessBriefActionStatus;
  cta: BusinessBriefCta;
  effort: BusinessBriefEffort;
  params: Record<string, unknown>;
  target_metric: string;
};

export type BusinessBriefProgressDAO = {
  value: number | null;
  n: number;
  early: boolean;
};

export type BusinessBriefResultDAO = {
  value: number | null;
  n: number | null;
  delta: number | null;
  verdict: BusinessBriefVerdict | null;
  measured_at: string | null;
};

/** The tracked action: started, completed, or recently measured. */
export type BusinessBriefActiveActionDAO = BusinessBriefActionDAO & {
  started_at: string | null;
  completed_at: string | null;
  day: number | null;
  of_days: number | null;
  baseline_value: number | null;
  baseline_n: number | null;
  progress: BusinessBriefProgressDAO | null;
  result: BusinessBriefResultDAO | null;
};

export type BusinessBriefVolumeDAO = {
  visitors?: number;
  savers?: number;
  recommenders?: number;
  list_adds?: number;
  list_adds_local?: number;
  /** Null until two weeks of search history exist. */
  discovered?: number | null;
};

export type BusinessBriefInsufficientDAO = {
  metric: string;
  current: number;
  needed: number;
};

export type BusinessBriefQuietSummaryDAO = {
  visitors: number;
  visit_save_rate: number;
  baseline_visit_save_rate: number | null;
};

export type BusinessWeeklyBriefDAO = {
  status: BusinessBriefStatus;
  /** ISO dates (YYYY-MM-DD). Null while `building`. */
  week_start: string | null;
  week_end: string | null;
  volume: BusinessBriefVolumeDAO;
  insight: BusinessBriefInsightDAO | null;
  action: BusinessBriefActionDAO | null;
  active_action: BusinessBriefActiveActionDAO | null;
  insufficient: BusinessBriefInsufficientDAO | null;
  summary: BusinessBriefQuietSummaryDAO | null;
  computed_at: string | null;
};

/** One row of GET brief/actions/: the active shape plus the week it came from. */
export type BusinessBriefActionHistoryItemDAO = BusinessBriefActiveActionDAO & {
  week_start: string;
};

export type BusinessBriefActionsListDAO = {
  actions: BusinessBriefActionHistoryItemDAO[];
};

export type BusinessMonthlyMetric = "visitors" | "savers" | "recommenders" | "list_adds" | "discovered";

export type BusinessMonthlyVolumeDAO = Partial<Record<BusinessMonthlyMetric, number | null>>;

export type BusinessMonthlyReportDAO = {
  /** `insight`/`quiet` = a real report; `insufficient_data` = triggered but too little data. */
  status: BusinessBriefStatus;
  /** ISO dates (YYYY-MM-DD). Null while `building`. */
  month_start: string | null;
  month_end: string | null;
  volume: BusinessMonthlyVolumeDAO;
  previous_volume: BusinessMonthlyVolumeDAO;
  /** Relative change vs the previous month (0.2 = +20%); null when not comparable. */
  deltas: Partial<Record<BusinessMonthlyMetric, number | null>>;
  top_mover: { metric: BusinessMonthlyMetric; change: number } | null;
  insufficient: BusinessBriefInsufficientDAO | null;
  summary: unknown;
  computed_at: string | null;
};
