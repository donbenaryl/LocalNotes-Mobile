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

/** Joins the web origin and the share path from `POST /collections/{id}/share/`. */
export function buildCollectionShareUrl(webUrl: string, path: string): string {
  const origin = webUrl.replace(/\/+$/, "");
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${suffix}`;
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
}

/** Save is enabled only when privacy changed, and "Specific People" has at least one person. */
export function canSavePrivacy({ original, next, specificUserIds }: PrivacyDraft): boolean {
  if (next === original) return false;
  return next !== "Specific People" || specificUserIds.length > 0;
}
