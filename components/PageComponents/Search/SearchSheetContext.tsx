import { createContext, useContext } from "react";

interface SearchSheetState {
  /** True while the shared results sheet is collapsed to its handle. */
  isCollapsed: boolean;
}

const SearchSheetContext = createContext<SearchSheetState>({
  isCollapsed: false,
});

export const SearchSheetProvider = SearchSheetContext.Provider;

export function useSearchSheetState(): SearchSheetState {
  return useContext(SearchSheetContext);
}
