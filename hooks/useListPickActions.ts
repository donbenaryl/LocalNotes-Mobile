import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { FormSubmitData } from '@/components/PageComponents/Profile/ListItemForm';
import listService from '@/http/list-api/list.service';
import { useCategories } from '@/hooks/useProfileList';
import { useListFormStore, type ListFormMode } from '@/stores/useListFormStore';
import { useToastStore } from '@/stores/useToastStore';
import { useUploadPickPhotos } from '@/hooks/useUploadPickPhotos';
import { useSyncPickVideo } from '@/hooks/useSyncPickVideo';
import {
  formSubmitToPickDraft,
  mapApiItemToPickDraft,
  mapPublicToItemShape,
} from '@/utils/listPickMappers';
import type { ListPickDraft } from '@/types/listForm';

export function useListPickActions(mode: ListFormMode) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const uploadPickPhotos = useUploadPickPhotos();
  const syncPickVideo = useSyncPickVideo();
  const { categories: categoryCatalog } = useCategories();
  const [isSubmittingPick, setIsSubmittingPick] = useState(false);

  const invalidatePickQueries = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['profile-picks'] });
  }, [queryClient]);

  const submitPick = useCallback(
    async (data: FormSubmitData, editingPick?: ListPickDraft | null) => {
      setIsSubmittingPick(true);
      try {
        if (editingPick?.serverItemId) {
          const preserveVerifiedLink =
            Boolean(editingPick.business) &&
            !data.businessId &&
            data.unverifiedBusiness === editingPick.businessDisplayName;

          const { data: response, error } = await listService.updateListItem(
            editingPick.serverItemId,
            {
              description: data.description,
              ...(data.businessId ? { business: data.businessId } : {}),
              ...(data.tags.length ? { new_tags: data.tags } : {}),
              categories: data.categories,
              ...(data.othersName ? { others_name: data.othersName } : {}),
              ...(!preserveVerifiedLink && data.unverifiedBusiness
                ? { unverified_business: data.unverifiedBusiness }
                : {}),
              ...(data.location !== undefined ? { location: data.location } : {}),
              ...(data.branchId
                ? { branch: data.branchId }
                : !data.businessId
                  ? { branch: null }
                  : {}),
            },
          );

          if (error) {
            showToast({
              type: 'error',
              message: error.message ?? t('profile.picks.updateError'),
            });
            throw new Error(error.message ?? t('profile.picks.updateError'));
          }

          await uploadPickPhotos(data.newFiles, editingPick.serverItemId);
          const videoChanged = Boolean(data.removeVideo) || Boolean(data.newVideo);
          await syncPickVideo(editingPick.serverItemId, {
            hadExisting: Boolean(editingPick.existingVideo),
            removed: Boolean(data.removeVideo),
            newVideo: data.newVideo ?? null,
          });

          let updated = response?.data;
          if (videoChanged) {
            const refreshed = await listService.fetchListItem(editingPick.serverItemId);
            updated = refreshed.data?.data ?? updated;
          }
          const draft = updated
            ? {
                ...mapApiItemToPickDraft(
                  mapPublicToItemShape(updated),
                  categoryCatalog,
                ),
                id: editingPick.id,
                linkedFromLibrary: editingPick.linkedFromLibrary,
                owner: editingPick.owner,
                ownerPersonalityColor: editingPick.ownerPersonalityColor,
              }
            : {
                ...formSubmitToPickDraft(data, editingPick),
                newFiles: undefined,
              };

          useListFormStore.getState().updateItem(mode, editingPick.id, draft);
          invalidatePickQueries();
          showToast({ type: 'success', message: t('saveToasts.pickUpdated') });
          return;
        }

        const { data: response, error } = await listService.createListItem({
          description: data.description,
          ...(data.businessId ? { business: data.businessId } : {}),
          ...(data.tags.length ? { new_tags: data.tags } : {}),
          categories: data.categories,
          ...(data.othersName ? { others_name: data.othersName } : {}),
          ...(data.unverifiedBusiness
            ? { unverified_business: data.unverifiedBusiness }
            : {}),
          ...(data.location ? { location: data.location } : {}),
          ...(data.branchId ? { branch: data.branchId } : {}),
        });

        if (error) {
          showToast({
            type: 'error',
            message: error.message ?? t('profile.picks.createError'),
          });
          throw new Error(error.message ?? t('profile.picks.createError'));
        }

        const created = response?.data;
        if (!created?.id) {
          showToast({
            type: 'error',
            message: t('profile.picks.createError'),
          });
          throw new Error(t('profile.picks.createError'));
        }

        await uploadPickPhotos(data.newFiles, created.id);
        await syncPickVideo(created.id, {
          hadExisting: false,
          removed: false,
          newVideo: data.newVideo ?? null,
        });

        let itemForDraft = created;
        if (data.newFiles.length || data.newVideo) {
          const refreshed = await listService.fetchListItem(created.id);
          if (refreshed.data?.data) {
            itemForDraft = mapPublicToItemShape(refreshed.data.data);
          }
        }

        const draft: ListPickDraft = {
          ...mapApiItemToPickDraft(itemForDraft, categoryCatalog),
          ...(editingPick ? { id: editingPick.id } : {}),
          linkedFromLibrary: false,
          // Prefer form category objects when API names didn't resolve against catalog.
          categories:
            data.categoryObjects.length > 0
              ? data.categoryObjects
              : mapApiItemToPickDraft(itemForDraft, categoryCatalog).categories,
        };

        if (editingPick) {
          useListFormStore.getState().updateItem(mode, editingPick.id, draft);
        } else {
          useListFormStore.getState().addItem(mode, draft);
        }
        invalidatePickQueries();
        showToast({
          type: 'success',
          message: t(editingPick ? 'saveToasts.pickUpdated' : 'saveToasts.pickSaved'),
        });
      } finally {
        setIsSubmittingPick(false);
      }
    },
    [categoryCatalog, invalidatePickQueries, mode, showToast, syncPickVideo, t, uploadPickPhotos],
  );

  return {
    submitPick,
    isSubmittingPick,
  };
}
