import type { QueryClient } from "@tanstack/react-query";
import type { UpdateCollectionDTO } from "@/http/collection-api/types";
import {
  patchCollectionCaches,
  removeCollectionFromListCaches,
  type CollectionEngagementPatch,
} from "@/utils/collectionCachePatch";

/** Cache patch that mirrors an update request (privacy other than "Specific People" clears people). */
export function optimisticUpdatePatch(dto: UpdateCollectionDTO): CollectionEngagementPatch {
  const patch: CollectionEngagementPatch = {};
  if (dto.name !== undefined) patch.name = dto.name;
  if (dto.privacy !== undefined) {
    patch.privacy = dto.privacy;
    if (dto.privacy !== "Specific People") patch.shared_with = [];
  }
  if (dto.shared_with !== undefined) patch.shared_with = dto.shared_with;
  return patch;
}

export function applyOptimisticUpdate(
  queryClient: QueryClient,
  id: string,
  dto: UpdateCollectionDTO,
) {
  patchCollectionCaches(queryClient, id, optimisticUpdatePatch(dto));
}

/** A moved collection leaves every list it was in and points at its new parent. */
export function applyOptimisticMove(
  queryClient: QueryClient,
  id: string,
  parent: string | null,
) {
  patchCollectionCaches(queryClient, id, { parent_id: parent });
  removeCollectionFromListCaches(queryClient, id);
}
