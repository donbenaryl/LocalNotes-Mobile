import { useToastStore } from "@/stores/useToastStore";
import {
  useSaveToCollectionStore,
  type PendingCollectionItem,
} from "@/stores/useSaveToCollectionStore";

type Translate = (key: string) => string;

/**
 * Shows the post-save toast ("Saved" + "Add to collection >") for a freshly saved item.
 * One helper for every save path so behavior is identical. Call it only after a successful
 * save, never on unsave or on error. The item is already saved; the action is optional.
 */
export function showSavedToast(item: PendingCollectionItem, t: Translate): string {
  return useToastStore.getState().show({
    type: "success",
    message: t("collections.toast.saved"),
    action: {
      label: t("collections.toast.addToCollection"),
      accessibilityLabel: t("collections.toast.addToCollectionA11y"),
      onPress: () => useSaveToCollectionStore.getState().open(item),
    },
  });
}

/** Success toast for the file-into-a-collection step: "Saved to <name>". */
export function showSavedToCollectionToast(name: string, t: (key: string, o: { name: string }) => string): string {
  return useToastStore.getState().show({
    type: "success",
    message: t("collections.toast.savedTo", { name }),
  });
}

/** Success toast after adding a saved item from the collection's own "+" sheet. */
export function showAddedToCollectionToast(name: string, t: (key: string, o: { name: string }) => string): string {
  return useToastStore.getState().show({
    type: "success",
    message: t("collections.add.added", { name }),
  });
}
