import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import listService from '@/http/list-api/list.service';
import { useToastStore } from '@/stores/useToastStore';
import type { PreparedPickVideo } from '@/utils/pickVideo';
import { planVideoSync } from '@/utils/pickVideoSync';

interface SyncPickVideoInput {
  hadExisting: boolean;
  removed: boolean;
  newVideo: PreparedPickVideo | null;
}

/**
 * Applies the video change after the pick itself is saved (delete old, then upload new). Never
 * throws: the pick stays saved and a failure is reported to the user, like pick photos.
 */
export function useSyncPickVideo() {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);

  return useCallback(
    async (itemId: string, input: SyncPickVideoInput) => {
      const plan = planVideoSync({
        hadExisting: input.hadExisting,
        removed: input.removed,
        hasNewVideo: input.newVideo !== null,
      });

      if (plan.deleteExisting) {
        const { error } = await listService.deletePickVideo(itemId);
        if (error) {
          showToast({ type: 'error', message: t('profile.picks.videoDeleteFailed') });
          return;
        }
      }

      if (plan.upload && input.newVideo) {
        const { error } = await listService.uploadPickVideo(itemId, input.newVideo);
        if (error) {
          showToast({ type: 'error', message: t('profile.picks.videoUploadFailed') });
        }
      }
    },
    [showToast, t],
  );
}
