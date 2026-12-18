export type SearchResultsKind =
  | "all"
  | "lists"
  | "collections"
  | "places"
  | "people"
  | "picks";

export type SearchSkeletonSection = "picks" | "lists" | "collections" | "people";

/** Ordered skeleton sections that mirror what each search tab renders once loaded. */
export function getSearchSkeletonSections(
  kind: SearchResultsKind,
): SearchSkeletonSection[] {
  switch (kind) {
    case "all":
      return ["picks", "lists", "collections", "people"];
    case "picks":
      return ["picks"];
    case "collections":
      return ["collections"];
    case "people":
      return ["people"];
    case "lists":
    case "places":
    default:
      return ["lists"];
  }
}
