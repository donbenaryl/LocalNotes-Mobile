import { getFeedTimeGroup, type FeedTimeGroup } from "@/utils/time";

const EDIT_THRESHOLD_MS = 60_000;

export interface CollectionMetaTimestamp {
  /** "updated" once edited after creation, otherwise "created". */
  kind: "created" | "updated";
  when: FeedTimeGroup;
}

/** Which timestamp to show on the detail header, plus its relative-time i18n bucket. */
export function collectionMetaTimestamp(
  createdAt: string,
  updatedAt: string,
  now: Date = new Date(),
  locale?: string,
): CollectionMetaTimestamp {
  const created = new Date(createdAt).getTime();
  const updated = new Date(updatedAt).getTime();
  const edited = Number.isFinite(created) && Number.isFinite(updated) && updated - created > EDIT_THRESHOLD_MS;
  return {
    kind: edited ? "updated" : "created",
    when: getFeedTimeGroup(edited ? updatedAt : createdAt, now, locale),
  };
}
