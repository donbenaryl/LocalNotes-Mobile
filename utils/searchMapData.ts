import type { BusinessItemDAO } from "@/http/business-api/types";
import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";

export type SearchMapMode = "all" | "lists" | "places" | "people";

export interface SearchMapSources {
  picks: ListItemPublic[];
  lists: ListItemDAO[];
  businesses: BusinessItemDAO[];
}

export interface SearchMapInputs {
  mode: SearchMapMode;
  picks?: ListItemPublic[];
  lists?: ListItemDAO[];
  businesses?: BusinessItemDAO[];
}

/** Stable identity so tabs without pins don't churn the map's marker memo. */
const EMPTY_LISTS: ListItemDAO[] = [];

/**
 * Which result set the single shared Search map draws for the active tab.
 * People are never plotted (their location is private); Collections and
 * People have no pins.
 */
export function selectSearchMapInputs(
  tab: string,
  sources: SearchMapSources,
): SearchMapInputs {
  switch (tab) {
    case "all":
      return {
        mode: "all",
        picks: sources.picks,
        lists: sources.lists,
        businesses: sources.businesses,
      };
    case "picks":
      return { mode: "lists", picks: sources.picks };
    case "lists":
      return { mode: "lists", lists: sources.lists };
    case "businesses":
      return { mode: "places", businesses: sources.businesses };
    default:
      return { mode: "lists", lists: EMPTY_LISTS };
  }
}
