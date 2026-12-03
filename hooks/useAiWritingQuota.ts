import { useQuery } from '@tanstack/react-query';
import listService from '@/http/list-api/list.service';
import type { AiWritingQuotaDAO } from '@/http/list-api/types';
import { toStatusError } from '@/utils/aiCredits';
import { useAuthStore } from '@/stores/useAuthStore';

export const AI_WRITING_QUOTA_QUERY_KEY = ['ai-writing-quota'] as const;

/** Free monthly list/pick AI writing allowance of the signed-in account (not branch scoped). */
export function useAiWritingQuota() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: AI_WRITING_QUOTA_QUERY_KEY,
    queryFn: async (): Promise<AiWritingQuotaDAO> => {
      const response = await listService.getAiWritingQuota();
      if (response.error) throw toStatusError(response.error);
      if (!response.data?.data) throw new Error('Empty AI writing quota response');
      return response.data.data;
    },
    enabled: isAuthenticated,
  });
}
