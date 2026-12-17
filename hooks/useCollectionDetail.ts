import { useQuery } from "@tanstack/react-query";
import collectionService from "@/http/collection-api/collection.service";
import { collectionKeys } from "@/utils/collectionQueryKeys";

/** One collection (with breadcrumb and depth) for the detail screen header. */
export function useCollectionDetail(collectionId: string | undefined) {
  return useQuery({
    queryKey: collectionKeys.detail(collectionId ?? ""),
    queryFn: async () => {
      const response = await collectionService.retrieveCollection(collectionId ?? "");
      if (response.error || !response.data?.data) {
        throw new Error(response.error?.message ?? "Collection not found");
      }
      return response.data.data;
    },
    enabled: Boolean(collectionId),
  });
}
