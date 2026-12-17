import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import collectionService from "@/http/collection-api/collection.service";
import type { CollectionDAO } from "@/http/collection-api/types";
import { useToastStore } from "@/stores/useToastStore";
import { nextLikeState, patchCollectionCaches } from "@/utils/collectionCachePatch";
import { collectionKeys } from "@/utils/collectionQueryKeys";
import { saveErrorMessage } from "@/utils/saveToast";

/** Optimistic like toggle for a collection; rolls back and toasts on failure. */
export function useCollectionLike(collection: Pick<CollectionDAO, "id" | "is_liked" | "likes">) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [isLiked, setIsLiked] = useState(collection.is_liked ?? false);
  const [likes, setLikes] = useState(collection.likes ?? 0);
  const [isLiking, setIsLiking] = useState(false);

  // Re-sync from props during render when the server values change.
  const serverKey = `${collection.id}:${collection.is_liked ?? false}:${collection.likes ?? 0}`;
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (prevServerKey !== serverKey) {
    setPrevServerKey(serverKey);
    setIsLiked(collection.is_liked ?? false);
    setLikes(collection.likes ?? 0);
  }

  const toggleLike = useCallback(async () => {
    if (isLiking) return;
    setIsLiking(true);
    const prev = { is_liked: isLiked, likes };
    const next = nextLikeState(isLiked, likes);
    setIsLiked(next.is_liked);
    setLikes(next.likes);
    patchCollectionCaches(queryClient, collection.id, next);

    const { error } = await collectionService.likeCollection(collection.id);
    if (error) {
      setIsLiked(prev.is_liked);
      setLikes(prev.likes);
      patchCollectionCaches(queryClient, collection.id, prev);
      showToast({
        type: "error",
        message: saveErrorMessage(error, t("collections.errors.like")),
      });
    } else {
      // Liked collections feed Saved > Collections.
      void queryClient.invalidateQueries({ queryKey: collectionKeys.saved() });
    }
    setIsLiking(false);
  }, [collection.id, isLiked, isLiking, likes, queryClient, showToast, t]);

  return { isLiked, likes, isLiking, toggleLike };
}
