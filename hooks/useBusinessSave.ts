import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import businessService from "@/http/business-api/business.service";
import { useToastStore } from "@/stores/useToastStore";
import { saveErrorMessage } from "@/utils/saveToast";
import { nextBusinessSaveState, patchBusinessSaveCaches } from "@/utils/businessCachePatch";
import { invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
import { showSavedToast } from "@/utils/savedToast";

export function useBusinessSave(
  businessId: string,
  initialIsSaved: boolean,
  initialSaveCount: number,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [isSaved, setIsSaved] = useState(initialIsSaved);
  const [saveCount, setSaveCount] = useState(initialSaveCount);
  const [isSaving, setIsSaving] = useState(false);

  // Re-sync from props during render when the server values change.
  const serverKey = `${businessId}:${initialIsSaved}:${initialSaveCount}`;
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (prevServerKey !== serverKey) {
    setPrevServerKey(serverKey);
    setIsSaved(initialIsSaved);
    setSaveCount(initialSaveCount);
  }

  const toggle = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    const prev = { isSaved, saveCount };
    const next = nextBusinessSaveState(isSaved, saveCount);
    setIsSaved(next.isSaved);
    setSaveCount(next.saveCount);
    patchBusinessSaveCaches(queryClient, businessId, {
      is_saved: next.isSaved,
      save_count: next.saveCount,
    });

    const { error } = next.isSaved
      ? await businessService.saveBusiness(businessId)
      : await businessService.unsaveBusiness(businessId);

    if (error) {
      setIsSaved(prev.isSaved);
      setSaveCount(prev.saveCount);
      patchBusinessSaveCaches(queryClient, businessId, {
        is_saved: prev.isSaved,
        save_count: prev.saveCount,
      });
      showToast({
        type: "error",
        message: saveErrorMessage(error, t("home.business.saveError")),
      });
    } else {
      // Unsaving cascades server-side: refresh collection counts/covers/membership.
      if (!next.isSaved) void invalidateCollectionCaches(queryClient);
      if (next.isSaved) {
        showSavedToast({ type: "business", id: businessId }, t);
      } else {
        showToast({ type: "success", message: t("saveToasts.businessUnsaved") });
      }
    }
    void queryClient.invalidateQueries({ queryKey: ["saved-businesses"] });
    setIsSaving(false);
  }, [businessId, isSaved, isSaving, queryClient, saveCount, showToast, t]);

  return { isSaved, saveCount, isSaving, toggle };
}
