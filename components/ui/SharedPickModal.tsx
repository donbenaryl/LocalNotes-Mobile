import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PickDetailModal } from '@/components/PageComponents/Profile/PickDetailModal';
import listService from '@/http/list-api/list.service';
import { useSharedPickStore } from '@/stores/useSharedPickStore';
import { useToastStore } from '@/stores/useToastStore';

/** Hosts the pick detail for pick share links (picks have no route of their own). */
export function SharedPickModal() {
  const { t } = useTranslation();
  const pickId = useSharedPickStore((s) => s.pickId);
  const close = useSharedPickStore((s) => s.close);

  const { data, isError } = useQuery({
    queryKey: ['list-item', pickId],
    enabled: Boolean(pickId),
    retry: 1,
    queryFn: async () => {
      const response = await listService.fetchListItem(pickId as string);
      if (response.error) throw response.error;
      return response.data?.data ?? null;
    },
  });

  console.log('[share-link] SharedPickModal', { pickId, hasData: Boolean(data), isError });
  const failed = Boolean(pickId) && (isError || data === null);
  useEffect(() => {
    if (!failed) return;
    useToastStore.getState().show({ type: 'error', message: t('common.sharedLinkUnavailable') });
    close();
  }, [failed, close, t]);

  if (!pickId || !data) return null;
  return <PickDetailModal visible onClose={close} data={data} viewOrigin="share_link" />;
}
