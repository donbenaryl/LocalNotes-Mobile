import { Keyboard } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import listService from '@/http/list-api/list.service';
import type { CreateListDTO, ListItemDAO } from '@/http/list-api/types';
import { useListFormStore, type ListFormMode } from '@/stores/useListFormStore';
import { useListDetailModalStore } from '@/stores/useListDetailModalStore';
import { useListCreatedStore } from '@/stores/useListCreatedStore';
import { useSectionRouteStore } from '@/stores/useSectionRouteStore';
import { HOME_HREF } from '@/constants/swipeNavigation';
import { useToastStore } from '@/stores/useToastStore';
import { itemsPayloadForApi } from '@/utils/listPickMappers';
import { flushListPickImages } from '@/utils/flushListPickImages';
import type { ListPickDraft } from '@/types/listForm';

const OTHERS_CATEGORY_NAME = 'Others';
const RECENT_LISTS_LOOKUP_LIMIT = 5;

function hasOthersCategory(
  categories: { name?: string }[] | undefined,
): boolean {
  return Boolean(
    categories?.some(
      (c) => c.name?.trim().toLowerCase() === OTHERS_CATEGORY_NAME.toLowerCase(),
    ),
  );
}

function buildPayload(mode: ListFormMode, status: 'Draft' | 'Published'): CreateListDTO {
  const state = useListFormStore.getState().getDraft(mode);
  const loc = state.location;
  const hasMeaningfulLocation = Boolean(
    loc && (loc.city?.trim() || loc.country?.trim()),
  );
  const isOthersSelected = hasOthersCategory(state.categories);
  const othersNameValue = state.others_name.trim();

  return {
    items: itemsPayloadForApi(state.items),
    name: state.name,
    categories: state.categories.map((c) => c.id).filter(Boolean),
    ...(hasMeaningfulLocation && loc ? { location: loc } : {}),
    notes: state.notes,
    privacy: state.shareOption,
    others_can_share: state.allowShare,
    others_can_comment: state.allowComments,
    shared_with: state.specificUsers,
    ...(isOthersSelected && othersNameValue ? { others_name: othersNameValue } : {}),
    status,
  };
}

interface SaveListOptions {
  status: 'Draft' | 'Published';
  itemsSnapshot: ListPickDraft[];
}

export function useListCreate(listId?: string) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const resetCreate = useListFormStore((s) => s.resetCreate);
  const resetEdit = useListFormStore((s) => s.resetEdit);
  const isEditing = Boolean(listId);
  const mode: ListFormMode = isEditing ? 'edit' : 'create';

  const mutation = useMutation({
    mutationFn: async ({ status, itemsSnapshot }: SaveListOptions) => {
      const payload = buildPayload(mode, status);
      const response = isEditing
        ? await listService.updateList(listId!, payload)
        : await listService.createList(payload);

      if (response.error) {
        throw new Error(response.error.message ?? 'Failed to save list');
      }

      const list = response.data?.data;
      if (list?.items?.length) {
        await flushListPickImages(list.items, itemsSnapshot);
      }
      // POST /lists returns the form shape; Home cards need the card shape.
      let cardList: ListItemDAO | null = null;
      if (!isEditing && status === 'Published' && list) {
        // Newest first (backend orders by -created_at), so the list just published is in the
        // first few rows; fetching them all would pull every list with its items and images.
        const mine = await listService.fetchLists({ status: 'Published', limit: RECENT_LISTS_LOOKUP_LIMIT });
        cardList = mine.data?.data?.find((l) => l.id === list.id) ?? null;
      }
      return { cardList };
    },
    onSuccess: (data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['profile-lists'] });
      if (listId) {
        void queryClient.invalidateQueries({ queryKey: ['list-detail', listId] });
        queryClient.removeQueries({ queryKey: ['list-edit', listId] });
      }
      Keyboard.dismiss();
      showToast({
        type: 'success',
        message:
          variables.status === 'Draft'
            ? t('listForm.draftSaved')
            : isEditing
              ? t('listForm.updateSuccess')
              : t('listForm.publishSuccess'),
      });
      // Navigate first, then reset the draft, so ListForm isn't re-rendered empty mid-transition.
      if (isEditing) {
        router.replace('/(app)/(stack)/profile' as never);
        if (listId) {
          useListDetailModalStore.getState().open(listId);
        }
      } else if (variables.status === 'Published') {
        // Land on Home › Discover › Lists with the new list pinned on top.
        useListCreatedStore.getState().requestListsFocus(data.cardList);
        const sections = useSectionRouteStore.getState();
        sections.requestSection('home');
        sections.resetSectionTab('home');
        router.navigate(HOME_HREF);
      } else {
        router.replace('/(app)/(stack)/profile');
      }
      if (isEditing) {
        resetEdit();
      } else {
        resetCreate();
      }
    },
    onError: (error, variables) => {
      showToast({
        type: 'error',
        message:
          variables.status === 'Draft'
            ? t('listForm.draftError')
            : error instanceof Error
              ? error.message
              : isEditing
                ? t('listForm.updateError')
                : t('listForm.publishError'),
      });
    },
  });

  return {
    saveList: mutation.mutate,
    saveListAsync: mutation.mutateAsync,
    isSaving: mutation.isPending,
  };
}
