import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import listService from '@/http/list-api/list.service';
import type { RNFile } from '@/http/types';
import { useToastStore } from '@/stores/useToastStore';
import { uploadFiles } from '@/utils/uploadFiles';

/**
 * Uploads pick photos after the pick itself is saved. Never throws: the pick stays saved and any
 * photo that still fails after retries is reported to the user instead of silently dropped.
 */
export function useUploadPickPhotos() {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);

  return useCallback(
    async (files: RNFile[], itemId: string) => {
      if (!files.length) return;
      const { failed } = await uploadFiles(files, (file) =>
        listService.uploadListItemImage(file, itemId),
      );
      if (failed.length) {
        showToast({
          type: 'error',
          message: t('profile.picks.photoUploadFailed', { count: failed.length }),
        });
      }
    },
    [showToast, t],
  );
}
