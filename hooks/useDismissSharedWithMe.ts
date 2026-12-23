import { useMutation, useQueryClient } from "@tanstack/react-query";
import accountService from "@/http/account-api/account.services";
import type {
  SharedEntityType,
  SharedWithMeDAO,
} from "@/http/account-api/types";
import { SHARED_WITH_ME_QUERY_KEY } from "@/hooks/useSharedWithMe";
import { collectionKeys } from "@/utils/collectionQueryKeys";

interface DismissVariables {
  entityType: SharedEntityType;
  entityId: string;
}

const BUCKET_BY_TYPE: Record<SharedEntityType, keyof SharedWithMeDAO> = {
  list: "lists",
  pick: "picks",
  offer: "offers",
  business: "businesses",
  profile: "profiles",
  collection: "collections",
};

function removeEntry(
  data: SharedWithMeDAO | undefined,
  entityType: SharedEntityType,
  entityId: string,
): SharedWithMeDAO | undefined {
  if (!data) return data;
  const bucket = BUCKET_BY_TYPE[entityType];
  const entries = data[bucket] ?? [];
  return {
    ...data,
    [bucket]: entries.filter((entry) => String(entry.entity.id) !== String(entityId)),
  };
}

/** Removes an item from "Shared with me" for the current user only. */
export function useDismissSharedWithMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ entityType, entityId }: DismissVariables) => {
      const response = await accountService.dismissSharedWithMe(entityType, entityId);
      // 404 means it is already gone for this user, which is the outcome we want.
      if (response.error && response.error.statusCode !== 404) {
        throw new Error(response.error.message ?? "Failed to remove item");
      }
    },
    onMutate: async ({ entityType, entityId }) => {
      await queryClient.cancelQueries({ queryKey: SHARED_WITH_ME_QUERY_KEY });
      const previous = queryClient.getQueryData<SharedWithMeDAO>(SHARED_WITH_ME_QUERY_KEY);
      queryClient.setQueryData<SharedWithMeDAO>(SHARED_WITH_ME_QUERY_KEY, (current) =>
        removeEntry(current, entityType, entityId),
      );
      return { previous };
    },
    onSuccess: (_data, { entityType, entityId }) => {
      // Re-apply in case a refetch raced the optimistic update and restored the item.
      queryClient.setQueryData<SharedWithMeDAO>(SHARED_WITH_ME_QUERY_KEY, (current) =>
        removeEntry(current, entityType, entityId),
      );
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(SHARED_WITH_ME_QUERY_KEY, context.previous);
      }
    },
    onSettled: (_data, _error, { entityType }) => {
      void queryClient.invalidateQueries({ queryKey: SHARED_WITH_ME_QUERY_KEY });
      if (entityType === "list") {
        void queryClient.invalidateQueries({ queryKey: ["profile-lists"] });
        void queryClient.invalidateQueries({ queryKey: ["home-lists"] });
      }
      if (entityType === "collection") {
        void queryClient.invalidateQueries({ queryKey: collectionKeys.all });
      }
    },
  });
}
