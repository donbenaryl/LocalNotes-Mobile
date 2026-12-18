import type { SearchSuggestionSource } from "@/constants/searchSuggestions";

export const MIN_DROPDOWN_HEIGHT = 200;

interface DropdownMaxHeightInput {
  windowHeight: number;
  topY: number;
  keyboardHeight: number;
  min?: number;
}

/** Space left between the dropdown's top edge and the keyboard, never below `min`. */
export function computeDropdownMaxHeight({
  windowHeight,
  topY,
  keyboardHeight,
  min = MIN_DROPDOWN_HEIGHT,
}: DropdownMaxHeightInput): number {
  return Math.max(min, windowHeight - topY - keyboardHeight);
}

/** Locale key for the small reason label shown beside a suggestion; null for none. */
export function reasonKeyForSource(
  source: SearchSuggestionSource,
): string | null {
  switch (source) {
    case "vibe_answers":
      return "search.fromYourVibeAnswers";
    case "vibe_often":
      return "search.vibeYouUseOften";
    case "popular_city":
      return "search.popularIn";
    case "trending":
      return "search.trendingNow";
    case "your_searches":
      return "search.fromYourSearches";
    default:
      return null;
  }
}
