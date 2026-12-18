export interface Tag {
  id:number;
  business?: string;
  new_tags: string[];
  description: string;
  unverified_business?:string;
}

export interface Account {
  id: string;
  name: string;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  profile_image: string | null;
  personality_color?: { [color: string]: number } | null;
  personality_name?: string | null;
  /**
   * The current viewer's personality match with this account, 0-100.
   * `null` when either side hasn't taken the quiz, this is the viewer's own account,
   * or the account hides its personality.
   */
  personality_match?: number | null;
  /**
   * The current viewer's blended overall similarity with this account, 0-100.
   * `null` when no UserSimilarity row exists. Clients pick this vs personality_match
   * via MATCH_SCORE_MODE.
   */
  overall_match?: number | null;
}

export interface TagDAO {
  name: string;
  id: string;
}

export interface UnverifiedBusiness {
  name: string;
  id: string;
}
export interface BusinessBranchDAO {
  id: string;
  name: string;
  location?: Location | null;
}

export interface BusinessDAO {
  id: string;
  name: string;
  location?: string | null; // Optional
  branches?: BusinessBranchDAO[];
  status: string;
  business_type: string;
  contact_email: string;
  phone_number?: string; // Optional
  logo?: string | null; // Optional
  website?: string;
  created_at?: string | Date;
  updated_at?: string | Date;
}
export interface ListItemImage {
  id: string;
  url: string;
}

/** Ready Pick video (additive; null/absent when the pick has none). Feeds show `thumbnail_url` only. */
export interface PickVideo {
  thumbnail_url: string;
  video_url: string;
  duration_seconds: number;
  size_bytes: number;
}

export interface PresignedPostForm {
  url: string;
  fields: Record<string, string>;
  key: string;
}

export interface PickVideoPresignDAO {
  video: PresignedPostForm;
  thumbnail: PresignedPostForm;
  max_video_bytes: number;
  expires_in: number;
}

export interface PickVideoPresignDTO {
  content_type: string;
  size_bytes: number;
}

export interface PickVideoConfirmDTO {
  duration_seconds: number;
}

export interface Item {
  id: string;
  business: BusinessDAO | null;
  tags: TagDAO[];
  categories: string[];
  others_name?: string | null;
  description: string;
  account: string;
  owner?: Account;
  unverified_business: UnverifiedBusiness | null;
  images?: ListItemImage[];
  video?: PickVideo | null;
  location?: Location | null;
  branch?: BusinessBranchDAO | null;
  is_favorite?: boolean;
  is_liked?: boolean;
  likes?: number;
}
export interface Location {
  street_address?: string | null;
  postal_code?: string | null;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}
export interface PopularVibeDAO {
  id: string;
  name: string;
  count: number;
}

export interface PopularVibesDAO {
  most_picked: PopularVibeDAO[];
  more: PopularVibeDAO[];
}

export interface Category {
  name: string;
  metadata: {
    list_count: number;
    updated_at: string; 
    pin_text: string;
  };
  id: string;
}

/** List item fields accepted by create/update list. Include ``id`` when updating so picks stay the same row (images preserved). */
export interface CreateListItemPayload {
  id?: string;
  business?: string;
  new_tags: string[];
  categories?: string[];
  others_name?: string;
  description: string;
  unverified_business?: string;
  location?: Location;
  branch?: string | null;
}

export interface CreateListDTO {
  name?: string;
  location?: Location;
  categories?: string[];
  items?: CreateListItemPayload[];
  notes?: string;
  privacy?: string;
  others_can_comment?: boolean;
  others_can_share?: boolean;
  shared_with?: string[];
  others_name?: string;
  status:string;
}
export interface ListItemDAO {
  id:string;
  /** Search only: id of the pick inside this list that explains the match (sorted first in `items`). */
  matched_item_id?: string | null;
  name: string;
  location: Location;
  categories: string[];
  others_name?: string;
  comments: number;
  items: Item[];
  /** List cover image URL when set */
  image_url?: string | null;
  notes: string;
  privacy: string;
  others_can_comment: boolean;
  others_can_share: boolean;
  shared_with: string[];
  published_at?: string;
  /** Last modification time; compare to published/created when showing "updated" */
  updated_at?: string;
  saves:number;
  shares: number;
  is_published:boolean;
  is_pinned:boolean;
  created_at:string;
  likes: number;
  is_saved:boolean;
  is_liked:boolean;
  account: Account;
  personality_color:{
    [color:string]: number
  }
  personality_name?: string;
  /** Mirror of `account.personality_match` — the viewer's match with the list owner. */
  personality_match?: number | null;
  /** Mirror of `account.overall_match` — blended overall similarity with the list owner. */
  overall_match?: number | null;
  status:string;
  account_is_followed:boolean;
}

export type ListDAO ={
  data: ListItemDAO[];
  message: string;
  pagination: {
    next: number | null;
    page: number;
    total: number;
  };
  success: boolean;
}

export interface serchDTO{
  query?:string;
  matchMin?: number;
  matchMax?: number;
  vibe?: string[];
  /** TraitSide slugs; AND across all selected sides. See `personality_sides` API param. */
  personalitySides?: string[];
  categoryIds?: string[];
  listItemId?: string;
  city?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  limit?: number;
  offset?: number;
  sortBy?: "created_at" | "match" | "distance";
  sortOrder?: "asc" | "desc";
  followingOnly?: boolean;
  businessId?: string;
}

/** Response from GET /lists/search/match-histogram and list-items/match-histogram. */
export interface MatchHistogramDAO {
  bins: number[];
  total: number;
}
export interface listDTO{
  category:string;
  category_id?:string;  // List category
  user_id?: string;
}
export interface userListDTO{
  userId:string;
}

export interface listedDTO{
  status:string;
  category?:string;
  business_id?: string;
  limit?: number;
}
export type communityPickItem = {
  id: string;
  name: string;
  notes: string;
  share_count: number;
  shares_summary: string;
  primary_image: string;
  created_at: string;
};

// types.ts - Add these types to your existing types file

export interface Comment {
  id: string;
  list: string;
  parent: string | null;
  content: string;
  account: Account;
  mentioned_accounts: Account[];
  replies_count: number;
  created_at: string;
  likes_count: number;
  is_liked?: boolean; // Optional field for client-side state
}
export interface CreateCommentDTO {
  content: string;
  parent?: string;
}

export interface UpdateCommentDTO {
  content: string;
}

export interface CommentsPagination {
  page: number;
  parent?: string;
}

/** Shape returned by ListItemPublicSerializer (GET /lists/list-items) */
export interface ListItemPublic {
  id: string;
  business_name: string | null;
  business_id: string | null;
  is_verified: boolean;
  is_favorite: boolean;
  is_liked?: boolean;
  likes?: number;
  saves?: number;
  is_owner: boolean;
  owner: Account;
  description: string;
  tags: TagDAO[];
  categories: string[];
  others_name?: string | null;
  images: ListItemImage[];
  video?: PickVideo | null;
  list_usage_count: number;
  location?: Location | null;
  branch?: BusinessBranchDAO | null;
  created_at?: string;
}

/** Payload for creating a standalone list item (POST /lists/items) */
export interface CreateListItemDTO {
  description: string;
  business?: string;
  new_tags?: string[];
  categories?: string[];
  others_name?: string;
  unverified_business?: string;
  location?: Location;
  branch?: string | null;
}

/** Payload for updating a standalone list item (PATCH /lists/items/<id>) */
export interface UpdateListItemDTO {
  description?: string;
  business?: string;
  new_tags?: string[];
  categories?: string[];
  others_name?: string;
  unverified_business?: string;
  location?: Location | null;
  branch?: string | null;
}

export type ListDescriptionKind = "pick" | "list";

/** Payload for POST /lists/ai/suggest-description */
export interface SuggestListDescriptionDTO {
  kind: ListDescriptionKind;
  /** Existing text to polish; empty to generate from context. */
  text: string;
  context: {
    name?: string;
    categories?: string[];
    tags?: string[];
    location?: { city?: string | null; region?: string | null; country?: string | null } | null;
    /** List only: the picks the intro note should reflect. */
    picks?: { name: string; category?: string; description?: string }[];
  };
}

export interface SuggestListDescriptionDAO {
  description: string;
  suggestions_used: number;
  suggestions_cap: number;
  suggestions_remaining: number;
}

/** Free monthly list/pick AI writing allowance of the signed-in account. */
export interface AiWritingQuotaDAO {
  used: number;
  cap: number;
  remaining: number;
}
