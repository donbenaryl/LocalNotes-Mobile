import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import collectionService from "@/http/collection-api/collection.service";
import type { CollectionDAO } from "@/http/collection-api/types";
import { useToastStore } from "@/stores/useToastStore";
import {
  nextCollectionSaveState,
  patchCollectionCaches,
} from "@/utils/collectionCachePatch";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { saveErrorMessage } from "@/utils/saveToast";
import { showSavedToast } from "@/utils/savedToast";

/** Optimistic save/unsave toggle for another user's public collection. */
export function useCollectionSave(
  collection: Pick<CollectionDAO, "id" | "is_saved" | "saves">,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [isSaved, setIsSaved] = useState(collection.is_saved ?? false);
  const [saves, setSaves] = useState(collection.saves ?? 0);
  const [isSaving, setIsSaving] = useState(false);

  const serverKey = `${collection.id}:${collection.is_saved ?? false}:${collection.saves ?? 0}`;
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (prevServerKey !== serverKey) {
    setPrevServerKey(serverKey);
    setIsSaved(collection.is_saved ?? false);
    setSaves(collection.saves ?? 0);
  }

  const toggleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    const prev = { is_saved: isSaved, saves };
    const next = nextCollectionSaveState(isSaved, saves);
    setIsSaved(next.is_saved);
    setSaves(next.saves);
    patchCollectionCaches(queryClient, collection.id, next);

    const { error } = next.is_saved
      ? await collectionService.saveCollection(collection.id)
      : await collectionService.unsaveCollection(collection.id);
    if (error) {
      setIsSaved(prev.is_saved);
      setSaves(prev.saves);
      patchCollectionCaches(queryClient, collection.id, prev);
      showToast({
        type: "error",
        message: saveErrorMessage(error, t("collections.errors.save")),
      });
    } else {
      if (next.is_saved) showSavedToast({ type: "collection", id: collection.id }, t);
      // Unsaving cascades server-side (nested copies), and the saved list changes either way.
      void queryClient.invalidateQueries({ queryKey: collectionKeys.all });
    }
    setIsSaving(false);
  }, [collection.id, isSaved, isSaving, queryClient, saves, showToast, t]);

  return { isSaved, saves, isSaving, toggleSave };
}
