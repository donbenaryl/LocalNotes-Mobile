import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useListFormStore } from '@/stores/useListFormStore';
import { mapSmartPickResultToPickDraft } from '@/utils/listPickMappers';
import { resolveImageUrl } from '@/utils/httpHelpers';
import type { ConversationResult } from '@/http/smart-pick-api/types';

type ShareTarget =
  | { kind: 'pick'; itemId: string }
  | { kind: 'business'; businessId: string }
  | null;

/** Save-to-list and share behaviour shared by the Smart Pick hero and backup cards. */
export function useSmartPickResultActions(result: ConversationResult) {
  const router = useRouter();
  const [shareOpen, setShareOpen] = useState(false);
  const pick = result.pick;

  const name = pick?.business?.name ?? pick?.unverified_business?.name ?? 'Unnamed place';
  const reasonText = result.description || pick?.description;
  const pickId = pick?.id;
  const businessId = pick?.business?.id;

  const shareTarget: ShareTarget = pickId
    ? { kind: 'pick', itemId: pickId }
    : businessId
      ? { kind: 'business', businessId }
      : null;

  const shareInfo = {
    title: name,
    subtitle: reasonText ?? undefined,
    imageUrl: resolveImageUrl(pick?.images[0]?.url),
  };

  const handleSaveToList = () => {
    const { resetCreate, setItems } = useListFormStore.getState();
    resetCreate();
    setItems('create', [mapSmartPickResultToPickDraft(result)]);
    router.push('/(app)/(stack)/lists/new' as never);
  };

  return {
    handleSaveToList,
    handleShare: () => setShareOpen(true),
    shareOpen,
    closeShare: () => setShareOpen(false),
    shareTarget,
    shareInfo,
  };
}
