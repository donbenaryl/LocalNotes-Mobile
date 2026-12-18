import { usePicksSearch } from "@/hooks/usePicksSearch";
import { useListSearch } from "@/hooks/useListSearch";
import { useCollectionSearch } from "@/hooks/useCollectionSearch";
import { usePeopleSearch } from "@/hooks/usePeopleSearch";

/**
 * Keeps the tab badge counts current while the search pager only mounts the
 * active tab and its neighbours. Shares query keys with the tab hooks, so it
 * adds observers but no extra network requests. Renders nothing.
 */
export function SearchResultCountsSync() {
  usePicksSearch();
  useListSearch();
  useCollectionSearch();
  usePeopleSearch();
  return null;
}
