import { SavedCollectionDetail } from "@/components/PageComponents/Collections/SavedCollectionDetail";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { SavedTab } from "./SavedTab";

/**
 * Saved tab body: the sub-tabs, or an opened collection in place. Switching here (rather than
 * inside SavedTab) keeps a single owner of the section's pull-to-refresh / paging handlers.
 */
export function SavedTabContent() {
  const collectionId = useSavedCollectionViewStore((s) => s.collectionId);
  return collectionId ? (
    <SavedCollectionDetail key={collectionId} collectionId={collectionId} />
  ) : (
    <SavedTab />
  );
}
