import { COLLECTION_NAME_MAX_LENGTH } from "@/http/collection-api/types";

/** Trimmed name as it will be sent to the API. */
export function normalizeCollectionName(raw: string): string {
  return raw.trim();
}

/** Trimmed description as it will be sent to the API (optional field). */
export function normalizeCollectionDescription(raw: string): string {
  return raw.trim();
}

/** Required, 1 to 30 characters after trimming. */
export function isCollectionNameValid(raw: string): boolean {
  const name = normalizeCollectionName(raw);
  return name.length > 0 && name.length <= COLLECTION_NAME_MAX_LENGTH;
}

/** Create-collection form gate: valid name, at least one person when sharing, no request in flight. */
export function canSaveCollection(input: {
  name: string;
  privacy: string;
  sharedCount: number;
  pending: boolean;
}): boolean {
  return (
    isCollectionNameValid(input.name) &&
    (input.privacy !== "Specific People" || input.sharedCount > 0) &&
    !input.pending
  );
}

/** Edit-collection gate: valid name, something actually changed, no request in flight. */
export function canSaveCollectionEdit(input: {
  name: string;
  description: string;
  initialName: string;
  initialDescription: string;
  pending: boolean;
}): boolean {
  const changed =
    normalizeCollectionName(input.name) !== input.initialName ||
    normalizeCollectionDescription(input.description) !== input.initialDescription;
  return isCollectionNameValid(input.name) && changed && !input.pending;
}
