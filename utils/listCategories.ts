import type { ListFormCategory } from "@/types/listForm";

export const OTHERS_CATEGORY_NAME = "Other";
export const MAX_SELECTED_CATEGORIES = 3;

/** True when a category *name* is the catch-all category ("Other", formerly "Others"). */
export function isOthersCategoryName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return normalized === "other" || normalized === "others";
}

export function hasOthersCategory(categories: ListFormCategory[]): boolean {
  return categories.some((c) => isOthersCategoryName(c.name));
}

/** Returns a copy with the catch-all "Other" category moved to the end; other order is preserved. */
export function sortOthersCategoryLast<T extends ListFormCategory>(categories: T[]): T[] {
  return [
    ...categories.filter((c) => !isOthersCategoryName(c.name)),
    ...categories.filter((c) => isOthersCategoryName(c.name)),
  ];
}

interface CategorizedItem {
  categories?: string[];
}

/**
 * Collect unique categories used by items (API returns names) and resolve them
 * to catalog `{ id, name }` entries. Catalog order is preserved for stable chips.
 */
export function resolveUsedCategories(
  items: CategorizedItem[],
  catalog: ListFormCategory[],
): ListFormCategory[] {
  const usedNames = new Set<string>();
  for (const item of items) {
    for (const name of item.categories ?? []) {
      const trimmed = name.trim();
      if (trimmed) usedNames.add(trimmed.toLowerCase());
    }
  }

  if (usedNames.size === 0) return [];

  return catalog.filter(
    (category) =>
      usedNames.has(category.name.trim().toLowerCase()) ||
      usedNames.has(category.id.toLowerCase()),
  );
}
