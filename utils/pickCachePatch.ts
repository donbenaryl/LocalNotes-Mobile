import type { QueryClient } from "@tanstack/react-query";
import type { ListItemPublic } from "@/http/list-api/types";

export type PickEngagementPatch = Partial<
  Pick<ListItemPublic, "is_liked" | "likes" | "is_favorite" | "saves">
>;

export function applyPickPatch(
  items: ListItemPublic[] | undefined,
  pickId: string,
  patch: PickEngagementPatch,
): ListItemPublic[] | undefined {
  if (!items) return items;
  return items.map((item) =>
    item.id === pickId ? { ...item, ...patch } : item,
  );
}

const PICK_LIST_KEYS = ["profile-picks", "profile-business-picks", "home-picks"];

export function patchPickCaches(
  queryClient: QueryClient,
  pickId: string,
  patch: PickEngagementPatch,
) {
  for (const key of PICK_LIST_KEYS) {
    queryClient.setQueriesData<ListItemPublic[]>({ queryKey: [key] }, (prev) =>
      applyPickPatch(prev, pickId, patch),
    );
  }
  queryClient.setQueryData<ListItemPublic | null>(["list-item", pickId], (prev) =>
    prev ? { ...prev, ...patch } : prev,
  );
}

export function nextSaveState(
  isSaved: boolean,
  saves: number,
): { isSaved: boolean; saves: number } {
  return isSaved
    ? { isSaved: false, saves: Math.max(0, saves - 1) }
    : { isSaved: true, saves: saves + 1 };
}
