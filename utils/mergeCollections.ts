import type { CollectionDAO } from "@/http/collection-api/types";
import { dedupeById } from "@/utils/dedupeById";

/** Own collections first, then other users' saved/liked ones; each collection appears once. */
export function mergeCollections(
  owned: CollectionDAO[],
  saved: CollectionDAO[],
): CollectionDAO[] {
  return dedupeById([...owned, ...saved]);
}
