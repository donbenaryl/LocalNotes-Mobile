import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { CategoryChip } from "@/components/ui/CategoryChip";
import {
  hasOthersCategory,
  MAX_SELECTED_CATEGORIES,
} from "@/utils/listCategories";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { PageHeader } from "@/components/ui/PageHeader";
import { BottomWrapper } from "@/components/ui/BottomWrapper";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { TextInput } from "@/components/ui/TextInput";
import { LocationInput } from "@/components/ui/LocationInput";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { Checkbox } from "@/components/ui/Checkbox";
import { RadioButton } from "@/components/ui/RadioButton";
import { useCategories } from "@/hooks/useProfileList";
import { useListCreate } from "@/hooks/useListCreate";
import { useAiWritingQuota } from "@/hooks/useAiWritingQuota";
import { useAiTextAssist } from "@/hooks/useAiTextAssist";
import { useSuggestListDescription } from "@/hooks/useSuggestListDescription";
import { useListEditHydration } from "@/hooks/useListEditHydration";
import { useListPickActions } from "@/hooks/useListPickActions";
import { useListFormStore, type ListFormMode } from "@/stores/useListFormStore";
import { useToastStore } from "@/stores/useToastStore";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { VISIBILITY_OPTIONS } from "@/constants/visibility";
import type { ListPickDraft, ListFormCategory } from "@/types/listForm";
import type { searchUserDAO } from "@/http/account-api/types";
import type {
  FormSubmitData,
  ListItemFormInitialData,
} from "@/components/PageComponents/Profile/ListItemForm";
import { ListFormPickRow } from "./ListFormPickRow";
import { ListPickFormModal } from "./ListPickFormModal";
import { LinkExistingPicksSection } from "./LinkExistingPicksSection";
import { UserSearchInput } from "@/components/ui/UserSearchInput";

const INTRO_MAX_LENGTH = 280;
const LIST_FORM_FOOTER_OFFSET = 120;

interface ListFormProps {
  step: 1 | 2;
  listId?: string;
}

export function ListForm({ step, listId }: ListFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor =
    colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const showToast = useToastStore((s) => s.show);
  const isEditing = Boolean(listId);
  const mode: ListFormMode = isEditing ? "edit" : "create";
  const { categories, isPending: categoriesLoading } = useCategories();
  const { saveList, isSaving } = useListCreate(listId);
  const {
    isLoading: isHydrating,
    isError: hydrationError,
    selectedUserDetails,
    setSelectedUserDetails,
  } = useListEditHydration(listId);
  const { submitPick, isSubmittingPick } = useListPickActions(mode);

  const draft = useListFormStore((s) => (mode === "edit" ? s.edit : s.create));
  const name = draft.name;
  const location = draft.location;
  const selectedCategories = draft.categories;
  const notes = draft.notes;
  const others_name = draft.others_name;
  const items = draft.items;
  const shareOption = draft.shareOption;
  const allowComments = draft.allowComments;
  const allowShare = draft.allowShare;
  const specificUsers = draft.specificUsers;

  const setName = useCallback(
    (value: string) => useListFormStore.getState().setName(mode, value),
    [mode],
  );
  const setLocation = useCallback(
    (value?: typeof location) =>
      useListFormStore.getState().setLocation(mode, value),
    [mode],
  );
  const setCategories = useCallback(
    (value: ListFormCategory[]) =>
      useListFormStore.getState().setCategories(mode, value),
    [mode],
  );
  const setNotes = useCallback(
    (value: string) => useListFormStore.getState().setNotes(mode, value),
    [mode],
  );
  const setOthersName = useCallback(
    (value: string) => useListFormStore.getState().setOthersName(mode, value),
    [mode],
  );
  const setShareOption = useCallback(
    (value: typeof shareOption) =>
      useListFormStore.getState().setShareOption(mode, value),
    [mode],
  );
  const setAllowComments = useCallback(
    (value: boolean) =>
      useListFormStore.getState().setAllowComments(mode, value),
    [mode],
  );
  const setAllowShare = useCallback(
    (value: boolean) => useListFormStore.getState().setAllowShare(mode, value),
    [mode],
  );
  const setSpecificUsers = useCallback(
    (value: string[]) =>
      useListFormStore.getState().setSpecificUsers(mode, value),
    [mode],
  );
  const removeItem = useCallback(
    (id: number) => useListFormStore.getState().removeItem(mode, id),
    [mode],
  );
  const checkDirty = useCallback(
    () => useListFormStore.getState().isDirty(mode),
    [mode],
  );

  const [pickModalVisible, setPickModalVisible] = useState(false);
  const [editingPick, setEditingPick] = useState<ListPickDraft | null>(null);
  const [createSelectedUserDetails, setCreateSelectedUserDetails] = useState<
    searchUserDAO[]
  >([]);

  const resolvedSelectedUserDetails = isEditing
    ? selectedUserDetails
    : createSelectedUserDetails;
  const setResolvedSelectedUserDetails = isEditing
    ? setSelectedUserDetails
    : setCreateSelectedUserDetails;

  const isOthersSelected = hasOthersCategory(selectedCategories);

  const locationDefaultValue = location
    ? [location.city, location.region, location.country]
        .filter(Boolean)
        .join(", ")
    : "";

  const selectedServerIds = useMemo(
    () =>
      items
        .map((item) => item.serverItemId)
        .filter((id): id is string => Boolean(id)),
    [items],
  );

  const suggestListDescription = useSuggestListDescription();
  const { data: aiQuota } = useAiWritingQuota();
  const notesAi = useAiTextAssist({
    value: notes,
    onChange: setNotes,
    maxLength: INTRO_MAX_LENGTH,
    request: async (text) =>
      (
        await suggestListDescription.mutateAsync({
          kind: "list",
          text,
          context: {
            name: name.trim(),
            categories: selectedCategories.map((c) => c.name),
            location,
            // The picks are the basis for a new intro note; they also give polish more to go on.
            picks: items.map((pick) => ({
              name: pick.businessDisplayName ?? pick.unverified_business ?? "",
              category: pick.categories?.[0]?.name,
              description: pick.description,
            })),
          },
        })
      ).description,
    remaining: aiQuota?.remaining ?? null,
    blockedReason:
      !notes.trim() && items.length === 0 ? t("common.ai.needPicks") : null,
  });

  const handleCancel = useCallback(() => {
    if (checkDirty()) {
      Alert.alert(t("listForm.discardTitle"), t("listForm.discardMessage"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("listForm.discardConfirm"),
          style: "destructive",
          onPress: () => router.back(),
        },
      ]);
      return;
    }
    router.back();
  }, [checkDirty, router, t]);

  const isStep1Valid = useMemo(
    () =>
      Boolean(name.trim()) &&
      selectedCategories.length > 0 &&
      (!isOthersSelected || Boolean(others_name.trim())) &&
      Boolean(notes.trim()) &&
      items.length > 0,
    [
      name,
      selectedCategories.length,
      isOthersSelected,
      others_name,
      notes,
      items.length,
    ],
  );

  const isDraftValid = useMemo(() => Boolean(name.trim()), [name]);

  const isStep2Valid = useMemo(
    () =>
      isStep1Valid &&
      (shareOption !== "Specific People" || specificUsers.length > 0),
    [isStep1Valid, shareOption, specificUsers.length],
  );

  const validateStep1 = useCallback((): boolean => {
    if (!name.trim()) {
      showToast({
        type: "error",
        message: t("listForm.validation.nameRequired"),
      });
      return false;
    }
    if (!selectedCategories.length) {
      showToast({
        type: "error",
        message: t("listForm.validation.categoryRequired"),
      });
      return false;
    }
    if (isOthersSelected && !others_name.trim()) {
      showToast({
        type: "error",
        message: t("listForm.validation.othersNameRequired"),
      });
      return false;
    }
    if (!notes.trim()) {
      showToast({
        type: "error",
        message: t("listForm.validation.notesRequired"),
      });
      return false;
    }
    if (!items.length) {
      showToast({
        type: "error",
        message: t("listForm.validation.picksRequired"),
      });
      return false;
    }
    return true;
  }, [
    name,
    selectedCategories.length,
    isOthersSelected,
    others_name,
    notes,
    items.length,
    showToast,
    t,
  ]);

  const savingRef = useRef(false);
  useEffect(() => {
    if (!isSaving) savingRef.current = false;
  }, [isSaving]);

  const handleDraftSave = useCallback(() => {
    if (isSaving || savingRef.current) return;
    savingRef.current = true;
    const snapshot = items.map((item) => ({ ...item }));
    saveList({ status: "Draft", itemsSnapshot: snapshot });
  }, [isSaving, items, saveList]);

  const handleContinueToShare = useCallback(() => {
    if (!validateStep1()) return;
    if (isEditing && listId) {
      router.push(`/(app)/(stack)/lists/${listId}/edit/share` as never);
      return;
    }
    router.push("/(app)/(stack)/lists/new/share");
  }, [isEditing, listId, router, validateStep1]);

  const handlePublish = useCallback(() => {
    if (isSaving || savingRef.current) return;
    savingRef.current = true;
    const snapshot = items.map((item) => ({ ...item }));
    saveList({ status: "Published", itemsSnapshot: snapshot });
  }, [isSaving, items, saveList]);

  const toggleCategory = (category: ListFormCategory) => {
    const isSelected = selectedCategories.some((c) => c.id === category.id);
    if (
      !isSelected &&
      selectedCategories.length >= MAX_SELECTED_CATEGORIES
    ) {
      showToast({
        type: "error",
        message: t("listForm.validation.categoryMax", {
          max: MAX_SELECTED_CATEGORIES,
        }),
      });
      return;
    }
    const next = isSelected
      ? selectedCategories.filter((c) => c.id !== category.id)
      : [...selectedCategories, category];
    const stillHasOthers = hasOthersCategory(next);
    setCategories(next);
    if (!stillHasOthers) setOthersName("");
  };

  const openCreatePick = () => {
    setEditingPick(null);
    setPickModalVisible(true);
  };

  const openEditPick = (pick: ListPickDraft) => {
    setEditingPick(pick);
    setPickModalVisible(true);
  };

  const handlePickSubmit = async (data: FormSubmitData) => {
    if (isSubmittingPick) return;
    try {
      await submitPick(data, editingPick);
      setPickModalVisible(false);
      setEditingPick(null);
    } catch {
      // Errors are toasted inside submitPick; keep modal open for retry.
    }
  };

  const pickInitialData: ListItemFormInitialData | undefined = editingPick
    ? {
        name:
          editingPick.businessDisplayName ?? editingPick.unverified_business,
        description: editingPick.description,
        tags: editingPick.new_tags,
        categories: editingPick.categories?.map((c) => c.name) ?? [],
        othersName: editingPick.others_name,
        images: editingPick.existingImages,
        video: editingPick.existingVideo,
        location: editingPick.location ?? null,
        businessId: editingPick.business,
        branchId: editingPick.branch ?? null,
      }
    : undefined;

  const handleAddUser = (user: searchUserDAO) => {
    if (resolvedSelectedUserDetails.some((u) => u.id === user.id)) return;
    const next = [...resolvedSelectedUserDetails, user];
    setResolvedSelectedUserDetails(next);
    setSpecificUsers(next.map((u) => u.id));
  };

  const handleRemoveUser = (userId: string) => {
    const next = resolvedSelectedUserDetails.filter((u) => u.id !== userId);
    setResolvedSelectedUserDetails(next);
    setSpecificUsers(next.map((u) => u.id));
  };

  if (isEditing && isHydrating) {
    return (
      <SafeAreaView
        edges={["bottom"]}
        className="flex-1 items-center justify-center bg-page dark:bg-dk-page"
      >
        <ActivityIndicator size="large" color={iconColor} />
        <Text className="mt-3 font-geist text-sm text-gray-500 dark:text-dk-muted">
          {t("common.pleaseWait")}
        </Text>
      </SafeAreaView>
    );
  }

  if (isEditing && hydrationError) {
    return (
      <SafeAreaView
        edges={["bottom"]}
        className="flex-1 items-center justify-center bg-page px-6 dark:bg-dk-page"
      >
        <Text className="text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
          {t("listForm.loadError")}
        </Text>
        <View className="mt-4 w-full max-w-xs">
          <LocalNotesButton
            label={t("listForm.back")}
            onPress={() => router.back()}
            variant="light"
          />
        </View>
      </SafeAreaView>
    );
  }

  if (step === 2) {
    return (
      <SafeAreaView
        edges={["bottom"]}
        className="flex-1 bg-page dark:bg-dk-page"
      >
        <PageHeader
          title={t("listForm.shareSettingsTitle")}
          leftChild={
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={8}
              className="h-8 w-8 items-center justify-center cursor-pointer"
            >
              <ChevronLeft size={19} color={iconColor} />
            </TouchableOpacity>
          }
        />

        <KeyboardAwareScrollView
          className="flex-1"
          bottomOffset={LIST_FORM_FOOTER_OFFSET}
          contentContainerStyle={{ paddingHorizontal: 24 }}
        >
          <View className="mb-6">
            <Text className="font-geist-bold text-xl text-ink dark:text-dk-text mt-2">
              {t("listForm.shareHeroTitle")}
            </Text>
            <Text className="mt-1 font-geist text-sm text-gray-500 dark:text-dk-muted">
              {t("listForm.shareHeroSubtitle")}
            </Text>
          </View>

          <View className="gap-2">
            {VISIBILITY_OPTIONS.map((option) => {
              const isActive = shareOption === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    setShareOption(option.value);
                    if (option.value !== "Specific People") {
                      setSpecificUsers([]);
                      setResolvedSelectedUserDetails([]);
                    }
                  }}
                  className={`flex-row items-center gap-3 rounded-2xl border p-3 cursor-pointer ${
                    isActive
                      ? "border-brand bg-brand-tint/40"
                      : "border-gray-200 dark:border-dk-border"
                  }`}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-card dark:bg-dk-card">
                    <Text className="text-base">{option.emoji}</Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                      {t(option.labelKey)}
                    </Text>
                    <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                      {t(option.descriptionKey)}
                    </Text>
                    {option.value === "Specific People" && isActive ? (
                      <UserSearchInput
                        selectedUsers={resolvedSelectedUserDetails}
                        onAddUser={handleAddUser}
                        onRemoveUser={handleRemoveUser}
                      />
                    ) : null}
                  </View>
                  <RadioButton selected={isActive} />
                </Pressable>
              );
            })}
          </View>

          <Text className="mb-2 mt-6 font-geist-medium text-sm text-ink dark:text-dk-text">
            {t("listForm.fields.permissions")}
          </Text>
          <View className="overflow-hidden rounded-2xl border border-gray-200 dark:border-dk-border">
            <View className="flex-row items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-dk-line">
              <View className="flex-1">
                <Text className="font-geist text-sm text-ink dark:text-dk-text">
                  {t("listForm.fields.allowComments")}
                </Text>
                <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                  {t("listForm.fields.allowCommentsHint")}
                </Text>
              </View>
              <Checkbox checked={allowComments} onChange={setAllowComments} />
            </View>
            <View className="flex-row items-center gap-3 px-4 py-3">
              <View className="flex-1">
                <Text className="font-geist text-sm text-ink dark:text-dk-text">
                  {t("listForm.fields.allowShare")}
                </Text>
                <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                  {t("listForm.fields.allowShareHint")}
                </Text>
              </View>
              <Checkbox checked={allowShare} onChange={setAllowShare} />
            </View>
          </View>
        </KeyboardAwareScrollView>

        <KeyboardStickyView
          style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
        >
          <BottomWrapper style={{ position: "relative" }}>
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <LocalNotesButton
                  label={t("listForm.back")}
                  onPress={() => router.back()}
                  variant="light"
                />
              </View>
              <View className="flex-1">
                {/* Submit Button */}
                <LocalNotesButton
                  label={
                    isEditing ? t("listForm.updateList") : t("listForm.publishList")
                  }
                  onPress={handlePublish}
                  variant="dark"
                  loading={isSaving}
                  disabled={!isStep2Valid || isSaving}
                  rightIcon={<ChevronRight size={18} color="#FFFFFF" />}
                  className="!bg-brand !border-brand"
                  textClassName="text-white"
                />
              </View>
            </View>
          </BottomWrapper>
        </KeyboardStickyView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["bottom"]}
      className="flex-1 bg-page dark:bg-dk-page"
    >
      <PageHeader
        title={
          isEditing ? t("listForm.editListTitle") : t("listForm.newListTitle")
        }
        leftChild={
          <TouchableOpacity
            onPress={handleCancel}
            hitSlop={8}
            className="cursor-pointer"
          >
            <Text className="font-geist-medium text-sm text-gray-500 dark:text-dk-muted">
              {t("listForm.cancel")}
            </Text>
          </TouchableOpacity>
        }
        rightChild={
          <TouchableOpacity
            onPress={handleDraftSave}
            disabled={!isDraftValid || isSaving}
            hitSlop={8}
            className="cursor-pointer"
          >
            <Text
              className={`font-geist-medium text-sm ${
                isDraftValid && !isSaving ? "text-brand dark:text-dk-text" : "text-gray-300 dark:text-dk-faint"
              }`}
            >
              {t("listForm.saveDraft")}
            </Text>
          </TouchableOpacity>
        }
      />

      <KeyboardAwareScrollView
        className="flex-1"
        bottomOffset={LIST_FORM_FOOTER_OFFSET}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
      >
        <View className="mb-6 mt-2">
          <Text className="font-geist-bold text-xl text-ink dark:text-dk-text">
            {isEditing ? t("listForm.editHeroTitle") : t("listForm.heroTitle")}{" "}
          </Text>
          <Text className="mt-1 font-geist text-sm text-gray-500 dark:text-dk-muted">
            {isEditing
              ? t("listForm.editHeroSubtitle")
              : t("listForm.heroSubtitle")}
          </Text>
        </View>

        <View className="gap-5">
          <View>
            <FieldLabel label={t("listForm.fields.listName")} required />
            <TextInput
              placeholder={t("listForm.placeholders.listName")}
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Categories */}
          <View>
            <FieldLabel label={t("listForm.fields.category")} required />
            {categoriesLoading ? (
              <Text className="font-geist text-sm text-gray-400">
                {t("common.pleaseWait")}
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {categories.map((category) => (
                    <CategoryChip
                      key={category.id}
                      label={category.name}
                      isSelected={selectedCategories.some(
                        (c) => c.id === category.id,
                      )}
                      onPress={() => toggleCategory(category)}
                    />
                  ))}
                </View>
              </ScrollView>
            )}
          </View>

          {isOthersSelected ? (
            <View>
              <FieldLabel
                label={t("listForm.fields.othersCategory")}
                required
              />
              <TextInput
                placeholder={t("listForm.placeholders.othersCategory")}
                value={others_name}
                onChangeText={setOthersName}
              />
            </View>
          ) : null}

          <View>
            <FieldLabel label={t("listForm.fields.location")} required />
            <LocationInput
              placeholder={t("listForm.placeholders.location")}
              defaultValue={locationDefaultValue}
              onLocationSelected={setLocation}
            />
          </View>

          <View>
            <FieldLabel
              label={t("listForm.fields.introNote")}
              required
              hint={t("listForm.fields.introNoteHint")}
            />
            <TextInput
              placeholder={t("listForm.placeholders.introNote")}
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={INTRO_MAX_LENGTH}
              ai={notesAi}
              enableVoice
            />
          </View>

          <View>
            <FieldLabel
              label={t("listForm.fields.yourPicks")}
              required
              hint={t("listForm.picksStatus", { count: items.length })}
            />
            <View className="gap-2">
              {items.map((pick) => (
                <ListFormPickRow
                  key={pick.id}
                  pick={pick}
                  onEdit={() => openEditPick(pick)}
                  onDelete={() => removeItem(pick.id)}
                />
              ))}
            </View>

            <Pressable
              onPress={openCreatePick}
              className="mt-3 flex-row items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-300 py-3 dark:border-dk-border cursor-pointer"
            >
              <Plus size={18} color={iconColor} />
              <Text className="font-geist-medium text-sm text-brand dark:text-dk-text">
                {t("profile.picks.addPick")}
              </Text>
            </Pressable>
          </View>

          <View>
            <FieldLabel
              label={t("listForm.fields.addFromPicks")}
              hint={t("listForm.fields.addFromPicksHint")}
            />
            <LinkExistingPicksSection
              mode={mode}
              selectedServerIds={selectedServerIds}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView
        style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
      >
        <BottomWrapper style={{ position: "relative" }}>
          <View className="flex-row items-center gap-3">
            <View className="flex-1" />
            <View className="flex-1">
              <LocalNotesButton
                label={t("listForm.next")}
                onPress={handleContinueToShare}
                variant="dark"
                disabled={!isStep1Valid || isSaving}
                rightIcon={<ChevronRight size={18} color="#FFFFFF" />}
                className="!bg-brand !border-brand"
                textClassName="text-white"
              />
            </View>
          </View>
        </BottomWrapper>
      </KeyboardStickyView>

      <ListPickFormModal
        visible={pickModalVisible}
        onClose={() => {
          setPickModalVisible(false);
          setEditingPick(null);
        }}
        onSubmit={handlePickSubmit}
        initialData={pickInitialData}
        isEditing={editingPick !== null}
        editTargetId={editingPick?.id}
        loading={isSubmittingPick}
      />
    </SafeAreaView>
  );
}
