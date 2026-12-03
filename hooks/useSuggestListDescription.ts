import { useMutation, useQueryClient } from '@tanstack/react-query';
import listService from '@/http/list-api/list.service';
import type {
  AiWritingQuotaDAO,
  SuggestListDescriptionDAO,
  SuggestListDescriptionDTO,
} from '@/http/list-api/types';
import { toStatusError } from '@/utils/aiCredits';
import { AI_WRITING_QUOTA_QUERY_KEY } from '@/hooks/useAiWritingQuota';

/**
 * Generate or polish a pick description / list intro note. Free, capped per account per month;
 * the response carries the new allowance, so the "left this month" hint updates immediately.
 */
export function useSuggestListDescription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dto: SuggestListDescriptionDTO): Promise<SuggestListDescriptionDAO> => {
      const response = await listService.suggestListDescription(dto);
      if (response.error) throw toStatusError(response.error);
      if (!response.data?.data) throw new Error('Empty suggest-description response');
      return response.data.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<AiWritingQuotaDAO>(AI_WRITING_QUOTA_QUERY_KEY, {
        used: data.suggestions_used,
        cap: data.suggestions_cap,
        remaining: data.suggestions_remaining,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: AI_WRITING_QUOTA_QUERY_KEY });
    },
  });
}
