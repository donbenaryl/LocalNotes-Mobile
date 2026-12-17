import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import collectionService from "@/http/collection-api/collection.service";
import type {
  AddCollectionItemDTO,
  CreateCollectionDTO,
  MoveCollectionItemDTO,
  UpdateCollectionDTO,
} from "@/http/collection-api/types";
import { invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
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
    onSuccess: refresh,
  });

  const deleteCollection = useMutation({
    mutationFn: async (id: string) => {
      const res = await collectionService.deleteCollection(id);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: refresh,
  });

  const moveCollection = useMutation({
    mutationFn: ({ id, parent }: { id: string; parent: string | null }) =>
      unwrapCollectionResult(
        collectionService.moveCollection(id, parent),
        t("collections.errors.moveCollection"),
      ),
    onSuccess: refresh,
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
