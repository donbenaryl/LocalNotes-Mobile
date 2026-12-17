import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import collectionService from "@/http/collection-api/collection.service";
import type {
  AddCollectionItemDTO,
  CreateCollectionDTO,
  MoveCollectionItemDTO,
  UpdateCollectionDTO,
} from "@/http/collection-api/types";
import {
  removeCollectionFromListCaches,
  restoreCollectionCaches,
  snapshotCollectionCaches,
  type CollectionCacheSnapshot,
} from "@/utils/collectionCachePatch";
import { applyOptimisticMove, applyOptimisticUpdate } from "@/utils/collectionOptimistic";
import { collectionKeys, invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
import { unwrapCollectionResult } from "@/utils/collectionPage";

/**
 * Collection write operations. Each throws an `Error` (message from the API, else a localized
 * fallback) so callers decide the toast/UI, and refreshes every collection cache on success
 * (counts, covers, item lists and the sheet's added state).
 *
 * Errors are surfaced to the caller, never toasted here, so the save flow can keep form state (4.6).
 */
export function useCollectionMutations() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const refresh = () => invalidateCollectionCaches(queryClient);
  // Fire-and-forget: the mutation resolves right away; the refetch reconciles in the background.
  const refreshInBackground = () => void refresh();

  /** Cancels in-flight fetches (they'd overwrite the optimistic change) and snapshots for rollback. */
  const begin = async (): Promise<CollectionCacheSnapshot> => {
    await queryClient.cancelQueries({ queryKey: collectionKeys.all });
    return snapshotCollectionCaches(queryClient);
  };
  const rollback = (_error: unknown, _vars: unknown, snapshot?: CollectionCacheSnapshot) => {
    if (snapshot) restoreCollectionCaches(queryClient, snapshot);
  };

  const createCollection = useMutation({
    mutationFn: (dto: CreateCollectionDTO) =>
      unwrapCollectionResult(collectionService.createCollection(dto), t("collections.errors.create")),
    onSuccess: refresh,
  });

  const updateCollection = useMutation({
    mutationFn: ({ id, ...dto }: UpdateCollectionDTO & { id: string }) =>
      unwrapCollectionResult(
        collectionService.updateCollection(id, dto),
        t("collections.errors.update"),
      ),
    onMutate: async ({ id, ...dto }) => {
      const snapshot = await begin();
      applyOptimisticUpdate(queryClient, id, dto);
      return snapshot;
    },
    onError: rollback,
    onSettled: refreshInBackground,
  });

  const deleteCollection = useMutation({
    mutationFn: async (id: string) => {
      const res = await collectionService.deleteCollection(id);
      if (res.error) throw new Error(res.error.message);
    },
    onMutate: async (id) => {
      const snapshot = await begin();
      removeCollectionFromListCaches(queryClient, id);
      return snapshot;
    },
    onError: rollback,
    onSuccess: (_data, id) => {
      // Drop the detail only once the server confirmed, so the open screen doesn't flash "not found".
      queryClient.removeQueries({ queryKey: collectionKeys.detail(id) });
    },
    onSettled: refreshInBackground,
  });

  const moveCollection = useMutation({
    mutationFn: ({ id, parent }: { id: string; parent: string | null }) =>
      unwrapCollectionResult(
        collectionService.moveCollection(id, parent),
        t("collections.errors.moveCollection"),
      ),
    onMutate: async ({ id, parent }) => {
      const snapshot = await begin();
      applyOptimisticMove(queryClient, id, parent);
      return snapshot;
    },
    onError: rollback,
    onSettled: refreshInBackground,
  });

  const addItem = useMutation({
    mutationFn: ({ collectionId, ...dto }: AddCollectionItemDTO & { collectionId: string }) =>
      unwrapCollectionResult(
        collectionService.addItem(collectionId, dto),
        t("collections.errors.addItem"),
      ),
    onSuccess: refresh,
  });

  const removeItem = useMutation({
    mutationFn: async ({
      collectionId,
      collectionItemId,
    }: {
      collectionId: string;
      collectionItemId: string;
    }) => {
      const res = await collectionService.removeItem(collectionId, collectionItemId);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: refresh,
  });

  const moveItem = useMutation({
    mutationFn: ({
      collectionId,
      ...dto
    }: MoveCollectionItemDTO & { collectionId: string }) =>
      unwrapCollectionResult(
        collectionService.moveItem(collectionId, dto),
        t("collections.errors.moveItem"),
      ),
    onSuccess: refresh,
  });

  return {
    createCollection,
    updateCollection,
    deleteCollection,
    moveCollection,
    addItem,
    removeItem,
    moveItem,
  };
}
