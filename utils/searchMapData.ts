import type { ListItemDAO, ListItemPublic } from "@/http/list-api/types";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";

export type SearchMapMode = "all" | "lists" | "places" | "people";

export interface SearchMapSources {
  picks: ListItemPublic[];
  lists: ListItemDAO[];
  people: UnifiedSearchPersonDAO[];
}

export interface SearchMapInputs {
  mode: SearchMapMode;
  picks?: ListItemPublic[];
  lists?: ListItemDAO[];
  people?: UnifiedSearchPersonDAO[];
}

/** Stable identity so tabs without pins don't churn the map's marker memo. */
const EMPTY_LISTS: ListItemDAO[] = [];

/**
 * Which result set the single shared Search map draws for the active tab.
 * Mirrors what each tab used to hand its own map (Collections has no pins).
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
        people: sources.people,
      };
    case "picks":
      return { mode: "lists", picks: sources.picks };
    case "lists":
      return { mode: "lists", lists: sources.lists };
    case "people":
      return { mode: "people", people: sources.people };
    default:
      return { mode: "lists", lists: EMPTY_LISTS };
  }
}
