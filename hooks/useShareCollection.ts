import { useCallback } from "react";
import { Share } from "react-native";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/Toast";
import { getWebAppUrl } from "@/http/environment.config";
import collectionService from "@/http/collection-api/collection.service";
import { buildCollectionShareUrl } from "@/utils/collectionMenu";
import type { CollectionDAO } from "@/http/collection-api/types";

/** Opens the native share sheet for a public collection (backend rejects non-public ones). */
export function useShareCollection(collection: Pick<CollectionDAO, "id" | "name">) {
  const { t } = useTranslation();
  return useCallback(async () => {
    const response = await collectionService.shareCollection(collection.id);
    const path = response.data?.data?.path;
    if (response.error || !path) {
      toast.error(response.error?.message ?? t("collections.errors.share"));
      return;
    }
    const url = buildCollectionShareUrl(getWebAppUrl(), path);
    await Share.share({ message: t("collections.share.message", { name: collection.name, url }) }).catch(
      () => undefined,
    );
  }, [collection.id, collection.name, t]);
}
