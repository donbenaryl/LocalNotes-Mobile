import { create } from "zustand";
import type { Href } from "expo-router";

export type SearchResultCountKind = "picks" | "lists" | "collections" | "businesses" | "people";

interface SearchResultCounts {
  picks: number;
  lists: number;
  collections: number;
  businesses: number;
  people: number;
}

interface SearchChromeStore {
  filterHeaderBottom: number | null;
  setFilterHeaderBottom: (bottom: number | null) => void;
  resultCounts: SearchResultCounts;
  setResultCount: (kind: SearchResultCountKind, count: number) => void;
  /** True from the "x" press until the empty-query results settle (covers the gap before the refetch starts). */
  isClearingSearch: boolean;
  setIsClearingSearch: (value: boolean) => void;
  /** Non-search screen to restore when leaving Search via back. */
  returnTo: Href | null;
  setReturnTo: (href: Href | null) => void;
  reset: () => void;
}

const EMPTY_COUNTS: SearchResultCounts = {
  picks: 0,
  lists: 0,
  collections: 0,
  businesses: 0,
  people: 0,
};

export const useSearchChromeStore = create<SearchChromeStore>((set) => ({
  filterHeaderBottom: null,
  setFilterHeaderBottom: (filterHeaderBottom) =>
    set((state) =>
      state.filterHeaderBottom === filterHeaderBottom
        ? state
        : { filterHeaderBottom },
    ),
  resultCounts: EMPTY_COUNTS,
  setResultCount: (kind, count) =>
    set((state) =>
      state.resultCounts[kind] === count
        ? state
        : { resultCounts: { ...state.resultCounts, [kind]: count } },
    ),
  isClearingSearch: false,
  setIsClearingSearch: (isClearingSearch) => set({ isClearingSearch }),
  returnTo: null,
  setReturnTo: (returnTo) => set({ returnTo }),
  reset: () =>
    set({
      filterHeaderBottom: null,
      resultCounts: EMPTY_COUNTS,
      isClearingSearch: false,
      returnTo: null,
    }),
}));
