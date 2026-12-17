import type { CollectionDAO, CollectionPrivacy } from "@/http/collection-api/types";

/** Joins the web origin and the share path from `POST /collections/{id}/share/`. */
export function buildCollectionShareUrl(webUrl: string, path: string): string {
  const origin = webUrl.replace(/\/+$/, "");
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${suffix}`;
}

/** Share is offered for public collections only (backend rejects the rest). */
export function canShareCollection(collection: Pick<CollectionDAO, "privacy" | "is_owner">): boolean {
  return collection.is_owner && collection.privacy === "Public";
}

/**
 * Collections that can receive a move: not the one being moved, and not where it already is.
 * Full descendant exclusion and the depth cap are enforced by the backend (Phase 7 adds the
 * nested picker); the root-only list used here cannot create a cycle.
 */
export function getMoveTargets<T extends Pick<CollectionDAO, "id">>(
  collections: T[],
  excludeId: string,
  currentParentId: string | null,
): T[] {
  return collections.filter((c) => c.id !== excludeId && c.id !== currentParentId);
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
