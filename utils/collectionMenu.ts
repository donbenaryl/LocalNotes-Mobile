import {
  COLLECTION_MAX_DEPTH,
  type CollectionDAO,
  type CollectionPrivacy,
} from "@/http/collection-api/types";

export type CollectionOrigin = "profile";

/** Route for the collection detail screen; `from` is added only when an origin is known. */
export function buildCollectionHref(collectionId: string, origin?: CollectionOrigin) {
  return {
    pathname: "/collections/[collectionId]" as const,
    params: origin ? { collectionId, from: origin } : { collectionId },
  };
}

/** Public web link for a collection, tagged as coming from a share link. */
export function buildCollectionShareUrl(webUrl: string, collectionId: string): string {
  const origin = webUrl.replace(/\/+$/, "");
  return `${origin}/collections/${encodeURIComponent(collectionId)}?origin=share_link`;
}

/** Cities joined for the card meta row, or null when the collection has none. */
export function formatCollectionLocations(locations: readonly string[] | undefined): string | null {
  const names = (locations ?? []).map((l) => l.trim()).filter(Boolean);
  return names.length > 0 ? names.join(", ") : null;
}

export type CollectionPrivacyIconKey = "globe" | "users" | "lock" | "user-check";

/** Translation key and icon for a collection's privacy, shown on cards. */
export function collectionPrivacyDisplay(privacy: CollectionPrivacy): {
  labelKey: string;
  iconKey: CollectionPrivacyIconKey;
} {
  switch (privacy) {
    case "Friends":
      return { labelKey: "collections.card.friends", iconKey: "users" };
    case "Specific People":
      return { labelKey: "collections.card.specificPeople", iconKey: "user-check" };
    case "Private":
      return { labelKey: "collections.card.private", iconKey: "lock" };
    default:
      return { labelKey: "collections.card.public", iconKey: "globe" };
  }
}

/** Share is offered for public collections only (backend rejects the rest). */
export function canShareCollection(collection: Pick<CollectionDAO, "privacy">): boolean {
  return collection.privacy === "Public";
}

/** Saving is for someone else's public collection (backend rejects own/non-public). */
export function canSaveCollection(
  collection: Pick<CollectionDAO, "privacy" | "is_owner">,
): boolean {
  return !collection.is_owner && collection.privacy === "Public";
}

/** UI switch: when false, collections are single-level (no browsing into or creating inside one). Backend still supports nesting. */
export const NESTED_COLLECTIONS_ENABLED = false;

/** A new (leaf) collection can be created inside a collection at `depth` only below the cap. */
export function canCreateInside(depth: number): boolean {
  return canNestUnder(depth, 1);
}

/** True when a subtree of `subtreeHeight` levels fits under a target at `targetDepth` (cap 3). */
export function canNestUnder(targetDepth: number, subtreeHeight: number): boolean {
  return targetDepth + subtreeHeight <= COLLECTION_MAX_DEPTH;
}

export interface MovePickerRow<T> {
  collection: T;
  /** The row can be chosen as the destination. */
  selectable: boolean;
  /** The row can be opened to browse its children. */
  canOpen: boolean;
}

interface MovePickerContext {
  /** The collection being moved; it and its descendants are never offered (no cycles). */
  excludeId?: string;
  /** Where the thing being moved lives now; shown, but not selectable. */
  currentId?: string | null;
  /** Depth of the collections being listed (root = 1). */
  depth: number;
  /** Levels in the moved subtree (collection = its height, item = 0). */
  subtreeHeight: number;
}

/**
 * Rows for one level of the nested move picker. The backend stays the source of truth for cycles
 * and the depth cap; this mirrors it so invalid destinations are never offered.
 */
export function buildMovePickerRows<T extends Pick<CollectionDAO, "id">>(
  collections: T[],
  { excludeId = "", currentId = null, depth, subtreeHeight }: MovePickerContext,
): MovePickerRow<T>[] {
  return collections
    .filter((c) => c.id !== excludeId)
    .map((collection) => ({
      collection,
      selectable: collection.id !== currentId && canNestUnder(depth, subtreeHeight),
      canOpen: canNestUnder(depth + 1, subtreeHeight),
    }));
}

interface PrivacyDraft {
  original: CollectionPrivacy;
  next: CollectionPrivacy;
  specificUserIds: string[];
  /** People the collection is currently shared with (only meaningful for "Specific People"). */
  originalUserIds?: string[];
}

function sameIds(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((id) => set.has(id));
}

/**
 * Save is enabled when privacy changed, or (staying on "Specific People") the people changed.
 * "Specific People" needs at least one person.
 */
export function canSavePrivacy({
  original,
  next,
  specificUserIds,
  originalUserIds = [],
}: PrivacyDraft): boolean {
  if (next !== "Specific People") return next !== original;
  if (specificUserIds.length === 0) return false;
  return original !== next || !sameIds(specificUserIds, originalUserIds);
}
