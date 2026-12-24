import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/Toast';
import accountService from '@/http/account-api/account.services';
import { hydrateUserProfile } from '@/services/authBootstrap';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { downgradeErrorMessage, isBusinessQueryKey } from '@/utils/downgrade';

const DOWNGRADE_STATUS_KEY = ['downgrade-status'] as const;

/** Whether a switch to an individual account is pending, and what it waits for. */
export function useDowngradeStatus(enabled: boolean) {
  return useQuery({
    queryKey: DOWNGRADE_STATUS_KEY,
    enabled,
    queryFn: async () => {
      const response = await accountService.getDowngradeStatus();
      if (response.error || !response.data?.data) throw response.error ?? new Error('No data');
      return response.data.data;
    },
  });
}

export function useDowngradeAccount() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const onError = (error: unknown) => {
    toast.error(downgradeErrorMessage(error, t('accountSettings.downgrade.failed')), {
      title: t('alerts.error'),
    });
  };

  const request = useMutation({
    mutationFn: async (dto: { password?: string }) => {
      const response = await accountService.downgradeToIndividual(dto);
      if (response.error || !response.data?.data) throw response.error ?? new Error('No data');
      return response.data.data;
    },
    onSuccess: async (status) => {
      queryClient.setQueryData(DOWNGRADE_STATUS_KEY, status);
      if (status.status !== 'completed') {
        toast.info(t('accountSettings.downgrade.scheduled'));
        return;
      }
      useBusinessStore.getState().reset();
      queryClient.removeQueries({ predicate: (query) => isBusinessQueryKey(query.queryKey) });
      await hydrateUserProfile(queryClient);
      toast.success(t('accountSettings.downgrade.completed'));
    },
    onError,
  });

  const withdraw = useMutation({
    mutationFn: async () => {
      const response = await accountService.withdrawDowngrade();
      if (response.error || !response.data?.data) throw response.error ?? new Error('No data');
      return response.data.data;
    },
    onSuccess: (status) => {
      queryClient.setQueryData(DOWNGRADE_STATUS_KEY, status);
      toast.success(t('accountSettings.downgrade.withdrawn'));
    },
    onError,
  });

  return { request, withdraw };
}
