import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/Toast";
import { saveErrorMessage, unwrapResult } from "@/utils/saveToast";
import listService from "@/http/list-api/list.service";
import spotlightService from "@/http/spotlight-api/spotlight.service";
import { invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
import { showSavedToast } from "@/utils/savedToast";

export function useSpotlightListSave(
  listId: string,
  initialSaveCount: number,
  spotlightItemId: string | null = null,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isSaved, setIsSaved] = useState(false);
  const [saveCount, setSaveCount] = useState(initialSaveCount);
  const [isSaving, setIsSaving] = useState(false);

  const toggle = async () => {
    if (isSaving) return;
    setIsSaving(true);
    const previousSaved = isSaved;
    const previousCount = saveCount;
    const nextSaved = !previousSaved;

    setIsSaved(nextSaved);
    setSaveCount(nextSaved ? previousCount + 1 : Math.max(0, previousCount - 1));

    try {
      unwrapResult(await listService.saveUnsaveList(listId), t("saveToasts.listSaveError"));
      if (nextSaved && spotlightItemId) {
        void spotlightService.logSaveEvent(spotlightItemId);
      }
      if (!nextSaved) void invalidateCollectionCaches(queryClient);
      if (nextSaved) showSavedToast({ type: "list", id: listId }, t);
      else toast.success(t("saveToasts.listUnsaved"));
    } catch (error) {
      setIsSaved(previousSaved);
      setSaveCount(previousCount);
      toast.error(saveErrorMessage(error as Error, t("saveToasts.listSaveError")));
    } finally {
      setIsSaving(false);
    }
  };

  return { isSaved, saveCount, isSaving, toggle };
}
