import {
  useCreateCollectionStore,
  type CreateCollectionRequest,
} from "@/stores/useCreateCollectionStore";
import {
  useSaveToCollectionStore,
  type PendingCollectionItem,
} from "@/stores/useSaveToCollectionStore";

/** Opens the create sheet over the save sheet; the save sheet stays open so cancelling resumes it. */
export function openCreateOverSave(
  item: PendingCollectionItem,
  parent?: { id: string; name: string },
): void {
  useCreateCollectionStore.getState().open({
    itemType: item.type,
    itemId: item.id,
    parentId: parent?.id,
    parentName: parent?.name,
  });
}

/** After a create that also filed an item, the save flow is done: close the save sheet too. */
export function closeSaveAfterCreate(request: CreateCollectionRequest | null): void {
  if (isSaveFlowRequest(request)) {
    useSaveToCollectionStore.getState().close();
  }
}

/** True for requests that file an item (opened from the save sheet), false for standalone creates. */
export function isSaveFlowRequest(request: CreateCollectionRequest | null): boolean {
  return Boolean(request?.itemType && request.itemId);
}

/** Longer than the sheet slide-down plus native dismissal, so a nested modal is gone before its parent closes. */
export const NESTED_DISMISS_DELAY_MS = 400;

/**
 * Closes the save sheet only after the nested create sheet has finished dismissing; closing a parent
 * modal mid-dismissal of its child leaves an invisible touch-blocking view on iOS. Returns a cancel.
 */
export function closeSaveAfterCreateDelayed(request: CreateCollectionRequest | null): () => void {
  if (!isSaveFlowRequest(request)) return () => {};
  const timer = setTimeout(() => closeSaveAfterCreate(request), NESTED_DISMISS_DELAY_MS);
  return () => clearTimeout(timer);
}
