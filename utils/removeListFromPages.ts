import type { InfiniteData } from "@tanstack/react-query";
import type { ListItemDAO } from "@/http/list-api/types";

/** Drops a list from every page of an infinite feed cache. */
export function removeListFromPages(
  data: InfiniteData<ListItemDAO[], number> | undefined,
  listId: ListItemDAO["id"],
): InfiniteData<ListItemDAO[], number> | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => page.filter((list) => list.id !== listId)),
  };
}

/** Drops a list from a flat feed cache. */
export function removeListFromArray(
  data: ListItemDAO[] | undefined,
  listId: ListItemDAO["id"],
): ListItemDAO[] | undefined {
  if (!data) return data;
  return data.filter((list) => list.id !== listId);
}
