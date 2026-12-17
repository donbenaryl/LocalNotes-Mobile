import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import listService from "@/http/list-api/list.service";
import type { ListItemPublic } from "@/http/list-api/types";
import { useToastStore } from "@/stores/useToastStore";
import { saveErrorMessage } from "@/utils/saveToast";
import { nextSaveState, patchPickCaches } from "@/utils/pickCachePatch";
import { invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
import { showSavedToast } from "@/utils/savedToast";

export function usePickSave(data: Pick<ListItemPublic, "id" | "is_favorite" | "saves">) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [isSaved, setIsSaved] = useState(data.is_favorite ?? false);
  const [saves, setSaves] = useState(data.saves ?? 0);
  const [isSaving, setIsSaving] = useState(false);

  // Re-sync from props during render (not in an effect) when the server values change.
  const serverKey = `${data.id}:${data.is_favorite ?? false}:${data.saves ?? 0}`;
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (prevServerKey !== serverKey) {
    setPrevServerKey(serverKey);
    setIsSaved(data.is_favorite ?? false);
    setSaves(data.saves ?? 0);
  }

  const toggleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    const prev = { isSaved, saves };
    const next = nextSaveState(isSaved, saves);
    setIsSaved(next.isSaved);
    setSaves(next.saves);
    patchPickCaches(queryClient, data.id, { is_favorite: next.isSaved, saves: next.saves });

    const { error } = await listService.setListItemFavorite(data.id, next.isSaved);
    if (error) {
      setIsSaved(prev.isSaved);
      setSaves(prev.saves);
      patchPickCaches(queryClient, data.id, { is_favorite: prev.isSaved, saves: prev.saves });
      showToast({
        type: "error",
        message: saveErrorMessage(error, t("profile.picks.favoriteError")),
      });
    } else {
      // Unsaving cascades server-side: refresh collection counts/covers/membership.
      if (!next.isSaved) void invalidateCollectionCaches(queryClient);
      if (next.isSaved) {
        showSavedToast({ type: "pick", id: data.id }, t);
      } else {
        showToast({ type: "success", message: t("saveToasts.pickUnfavorited") });
      }
    }
    setIsSaving(false);
  }, [data.id, isSaved, isSaving, queryClient, saves, showToast, t]);

  return { isSaved, saves, isSaving, toggleSave };
}
