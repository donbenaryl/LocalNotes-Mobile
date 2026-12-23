import type { SharedByMeDAO, SharedWithMeDAO } from "@/http/account-api/types";

export const EMPTY_SHARED_WITH_ME: SharedWithMeDAO = {
  lists: [],
  picks: [],
  offers: [],
  businesses: [],
  profiles: [],
  collections: [],
};

export const EMPTY_SHARED_BY_ME: SharedByMeDAO = {
  lists: [],
  picks: [],
  offers: [],
  businesses: [],
  profiles: [],
  collections: [],
};

type SharedBuckets = Pick<
  SharedWithMeDAO,
  "lists" | "picks" | "offers" | "businesses" | "profiles" | "collections"
>;

/** Fill missing buckets so older API payloads still count as empty rather than crashing. */
export function normalizeSharedWithMe(
  data: Partial<SharedWithMeDAO> | undefined,
): SharedWithMeDAO {
  return {
    lists: data?.lists ?? [],
    picks: data?.picks ?? [],
    offers: data?.offers ?? [],
    businesses: data?.businesses ?? [],
    profiles: data?.profiles ?? [],
    collections: data?.collections ?? [],
  };
}

export function normalizeSharedByMe(
  data: Partial<SharedByMeDAO> | undefined,
): SharedByMeDAO {
  return {
    lists: data?.lists ?? [],
    picks: data?.picks ?? [],
    offers: data?.offers ?? [],
    businesses: data?.businesses ?? [],
    profiles: data?.profiles ?? [],
    collections: data?.collections ?? [],
  };
}

/** Total shared rows across every bucket, including collections. */
export function countSharedItems(shared: SharedBuckets): number {
  return (
    shared.lists.length +
    shared.picks.length +
    shared.offers.length +
    shared.businesses.length +
    shared.profiles.length +
    shared.collections.length
  );
}
