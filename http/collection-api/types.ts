import type { ShareOption } from "@/types/listForm";
import type { BusinessItemDAO } from "@/http/business-api/types";
import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";

/** Same four values as lists (Phase 0.2); no new collection-only value. */
export type CollectionPrivacy = ShareOption;

export type CollectionItemType = "pick" | "list" | "business" | "collection";

/** Max name length enforced by the backend (and the create/rename forms). */
export const COLLECTION_NAME_MAX_LENGTH = 30;

/** Max description length; matches the list intro note. */
export const COLLECTION_DESCRIPTION_MAX_LENGTH = 280;

/** Home, Search and profiles hide other people's collections with fewer items than this. */
export const COLLECTION_FEED_MIN_ITEMS = 2;

/** Max nesting depth (Phase 0.3): root = 1. */
export const COLLECTION_MAX_DEPTH = 3;

export interface CollectionOwner {
  id: string;
  name: string;
  username?: string | null;
  profile_image?: string | null;
}

/** Search only: the contained item that explains why a collection matched. */
export interface CollectionMatchedItem {
  item_type: CollectionItemType;
  id: string;
  name: string | null;
  image_url: string | null;
}

/** Card payload from `CollectionSerializer`. `cover_images` entries may be null (use NoImage). */
export interface CollectionDAO {
  id: string;
  name: string;
  description: string;
  privacy: CollectionPrivacy;
  parent_id: string | null;
  owner: CollectionOwner;
  is_owner: boolean;
  is_saved: boolean;
  is_liked: boolean;
  likes: number;
  saves: number;
  shared_with: string[];
  cover_images: (string | null)[];
  item_count: number;
  /** Set by discover search when the match came from an item inside the collection. */
  matched_item?: CollectionMatchedItem | null;
  /** Distinct cities of the items you can see in the collection (newest first). */
  locations: string[];
  created_at: string;
  updated_at: string;
}

export interface CollectionBreadcrumbEntry {
  id: string | null;
  name: string | null;
  /** False when the viewer cannot open this ancestor (its name is hidden). */
  is_accessible: boolean;
}

export interface CollectionDetailDAO extends CollectionDAO {
  breadcrumb: CollectionBreadcrumbEntry[];
  /** Depth from the root (root = 1). */
  depth: number;
  /** Levels in this collection's subtree (leaf = 1); `depth + height` must stay within the cap. */
  height: number;
}

/** A collection row in the membership sheet: the card plus whether it holds the item. */
export interface CollectionMembershipDAO extends CollectionDAO {
  contains: boolean;
}

interface CollectionItemBase {
  /** `CollectionItem` row id (used to remove/move), not the target id. */
  id: string;
  added_at: string;
}

export type CollectionItemDAO =
  | (CollectionItemBase & { item_type: "pick"; item: ListItemPublic })
  | (CollectionItemBase & { item_type: "list"; item: ListItemDAO })
  | (CollectionItemBase & { item_type: "business"; item: BusinessItemDAO })
  | (CollectionItemBase & { item_type: "collection"; item: CollectionDAO });

export interface CollectionPageQuery {
  page?: number;
}

export interface ProfileCollectionsQuery extends CollectionPageQuery {
  /** Hide other people's collections with fewer visible items (never the viewer's own). */
  min_items?: number;
}

export interface MembershipQuery extends CollectionPageQuery {
  /** A collection id for its children, or `root` for top-level only. */
  parent?: string;
}

export interface MyCollectionsQuery extends CollectionPageQuery {
  /** A collection id for its children, or `root` for top-level only. */
  parent?: string;
  contains_item_id?: string;
}

export interface DiscoverCollectionsQuery extends CollectionPageQuery {
  query?: string;
  city?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  /** Also list the viewer's own collections (default: other users' only). */
  include_own?: boolean;
  /** With a location filter, also list collections without any located content, after the matches. */
  include_unlocated?: boolean;
  /** Hide other people's collections with fewer visible items (never the viewer's own). */
  min_items?: number;
}

export interface CreateCollectionDTO {
  name: string;
  description?: string;
  privacy?: CollectionPrivacy;
  shared_with?: string[];
  parent?: string | null;
  /** Optional initial item so create + add is one atomic call. */
  item_type?: CollectionItemType;
  item_id?: string;
}

export interface UpdateCollectionDTO {
  name?: string;
  description?: string;
  privacy?: CollectionPrivacy;
  shared_with?: string[];
}

export interface AddCollectionItemDTO {
  item_type: CollectionItemType;
  item_id: string;
}

export interface MoveCollectionItemDTO {
  /** `CollectionItem` row id. */
  item_id: string;
  destination: string;
}

export interface CollectionItemRefDAO {
  id: string;
  item_type: CollectionItemType;
  collection_id: string;
}

export interface CollectionShareDAO {
  id: string;
  name: string;
  path: string;
}
