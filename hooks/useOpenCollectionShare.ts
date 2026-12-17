import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionDAO } from "@/http/collection-api/types";
import { overlays } from "@/stores/useOverlayStore";

/** Opens the shared ShareToUsersSheet (in-app recipients + share apps) for a collection. */
export function useOpenCollectionShare(
  collection: Pick<CollectionDAO, "id" | "name" | "item_count" | "cover_images">,
) {
  const { t } = useTranslation();
  return useCallback(() => {
    overlays.openShare({
      target: { kind: "collection", collectionId: collection.id },
      shareInfo: {
        title: collection.name,
        subtitle: t("collections.card.itemCount", { count: collection.item_count }),
        imageUrl: collection.cover_images.find((url): url is string => Boolean(url)) ?? null,
      },
    });
  }, [collection.id, collection.name, collection.item_count, collection.cover_images, t]);
}
