import { useState } from 'react';
import { AppScrollView } from '@/components/ui/AppScrollView';
import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';
import { GuardedHeader } from '@/components/ui/layout/GuardedHeader';
import { LocationPickerChip } from '@/components/ui/LocationInputModal';
import { useSelectableLocation } from '@/hooks/useSelectableLocation';
import { useCreateSmartPick } from '@/hooks/useCreateSmartPick';
import type { ConversationRequest } from '@/http/smart-pick-api/types';
import { SmartPickForm } from './Form/SmartPickForm';
import { SmartPickResults } from './Result/SmartPickResults';
import type { searchUserDAO } from '@/http/account-api/types';
import { EMPTY_SMART_PICK_FORM, type SmartPickFormState } from './types';
import { View } from 'react-native';

export function SmartPickTab() {
  const [step, setStep] = useState<'form' | 'result'>('form');
  const [formState, setFormState] = useState<SmartPickFormState>(EMPTY_SMART_PICK_FORM);
  const {
    cityLabel,
    isLoading: isLocationLoading,
    coordinates,
    isAllSelected,
    onLocationSelected,
    onAllSelected,
    onCurrentLocationEnabled,
  } = useSelectableLocation();
  const { createSmartPick, conversation, isCreating, error, reset } = useCreateSmartPick();

  const handleChange = (patch: Partial<SmartPickFormState>) => {
    setFormState((current) => ({ ...current, ...patch }));
  };

  const handleAddLinkedUser = (user: searchUserDAO) => {
    setFormState((current) => ({ ...current, linkedUsers: [...current.linkedUsers, user] }));
  };

  const handleRemoveLinkedUser = (userId: string) => {
    setFormState((current) => ({
      ...current,
      linkedUsers: current.linkedUsers.filter((user) => user.id !== userId),
    }));
  };

  const submit = async (linkedUserIds: string[]) => {
    const hasSelection =
      formState.mode === 'Personality' ? formState.engine : formState.vibes.length > 0;
    if (!formState.occasion || !formState.timeOfDay || !hasSelection) return;

    const dto: ConversationRequest = {
      occassion: formState.occasion,
      time_of_day: formState.timeOfDay,
      orientation: formState.mode.toUpperCase() as ConversationRequest['orientation'],
      personality: formState.mode === 'Personality' ? formState.engine : null,
      vibe: formState.mode === 'Vibe' ? (formState.vibes[0] ?? null) : null,
      vibes: formState.mode === 'Vibe' ? formState.vibes : [],
      linked_users: linkedUserIds,
      is_free_text: false,
      ...(coordinates ? { lat: coordinates.latitude, lng: coordinates.longitude } : {}),
    };

    try {
      await createSmartPick(dto);
      setStep('result');
    } catch {
      // Error is already surfaced via the `error` state below.
    }
  };

  const handleSubmit = () => {
    void submit(formState.linkedUsers.map((user) => user.id));
  };

  const handleSkip = () => {
    void submit([]);
  };

  const handleBackToForm = () => {
    reset();
    setStep('form');
  };

  const locationChip = (
    <View className="mb-2 flex-row items-center justify-end">
      <LocationPickerChip
        cityLabel={cityLabel}
        isLoading={isLocationLoading}
        isAllSelected={isAllSelected}
        onLocationSelected={onLocationSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
      />
    </View>
  );

  if (step === 'result' && conversation) {
    return (
      <AppScrollView contentContainerClassName="pb-28" showsVerticalScrollIndicator={false}>
        <View className="px-4">
          <GuardedHeader />
          {locationChip}
        </View>
        <SmartPickResults
          conversation={conversation}
          onBack={handleBackToForm}
          coordinates={coordinates}
        />
      </AppScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-page dark:bg-dk-page"
      contentContainerClassName="pb-28 px-4"
      scrollToFocusedInput
      showsVerticalScrollIndicator={false}
    >
      <GuardedHeader />
      <SmartPickForm
        formState={formState}
        onChange={handleChange}
        onAddLinkedUser={handleAddLinkedUser}
        onRemoveLinkedUser={handleRemoveLinkedUser}
        onSubmit={handleSubmit}
        onSkip={handleSkip}
        isSubmitting={isCreating}
        errorMessage={error}
        cityLabel={cityLabel}
        isLocationLoading={isLocationLoading}
        isAllSelected={isAllSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
        onLocationSelected={onLocationSelected}
      />
    </KeyboardAwareScrollView>
  );
}
