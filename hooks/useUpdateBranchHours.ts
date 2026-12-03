import { useUpdateBranch } from "@/hooks/useUpdateBranch";
import type { BusinessItemDAO, OpeningHours } from "@/http/business-api/types";

/** Hours-only wrapper used by Business Home; prefer `useUpdateBranch` for full edits. */
export function useUpdateBranchHours({
  onSuccess,
}: { onSuccess?: (data: BusinessItemDAO) => void } = {}) {
  const mutation = useUpdateBranch({ onSuccess });

  return {
    ...mutation,
    mutateAsync: async ({
      branchId,
      openingHours,
    }: {
      branchId: string;
      openingHours: OpeningHours;
    }) => mutation.mutateAsync({ branchId, openingHours }),
  };
}
