import { COLLECTION_NAME_MAX_LENGTH } from "@/http/collection-api/types";

/** Trimmed name as it will be sent to the API. */
export function normalizeCollectionName(raw: string): string {
  return raw.trim();
}

/** Required, 1 to 30 characters after trimming. */
export function isCollectionNameValid(raw: string): boolean {
  const name = normalizeCollectionName(raw);
  return name.length > 0 && name.length <= COLLECTION_NAME_MAX_LENGTH;
}
