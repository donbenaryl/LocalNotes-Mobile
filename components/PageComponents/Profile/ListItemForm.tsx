import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type ScrollViewInstance,
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Reanimated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CheckCircle } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/ui/TextInput";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { Modal } from "@/components/ui/Modal";
import { LocationInput } from "@/components/ui/LocationInput";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { CategoryChip } from "@/components/ui/CategoryChip";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Tags } from "./Tags";
import { PickVideoField } from "./PickVideoField";
import type { PreparedPickVideo } from "@/utils/pickVideo";
import {
  DEFAULT_MAX_IMAGE_FILES,
  ImageUploadField,
  type UploadedImageFile,
} from "@/components/ui/ImageUploadField";
import businessService from "@/http/business-api/business.service";
import listService from "@/http/list-api/list.service";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { isPickSaveDisabled } from "@/utils/pickFormState";
import { useToastStore } from "@/stores/useToastStore";
import { useCategories } from "@/hooks/useProfileList";
import {
  getSuggestedVibes,
  hasVibeTag,
  toggleVibeTag,
} from "@/utils/categoryVibes";
import { useAiWritingQuota } from "@/hooks/useAiWritingQuota";
import { useAiTextAssist } from "@/hooks/useAiTextAssist";
import { useSuggestListDescription } from "@/hooks/useSuggestListDescription";
import {
  hasOthersCategory,
  MAX_SELECTED_CATEGORIES,
  sortOthersCategoryLast,
} from "@/utils/listCategories";
import type { BusinessItemDAO, BusinessLocation } from "@/http/business-api/types";
import type { Location, PickVideo } from "@/http/list-api/types";
import type { RNFile } from "@/http/types";
import type { ListFormCategory } from "@/types/listForm";

const DESCRIPTION_MAX_LENGTH = 180;
const FORM_CHROME = 160;
const FOOTER_BOTTOM_OFFSET = 96;

export interface FormSubmitData {
  businessId: string;
  unverifiedBusiness?: string;
  displayName?: string;
  tags: string[];
  /** Selected category ids — what the API expects. */
  categories: string[];
  /** Same selection as {id, name} pairs so callers can display labels without a catalog lookup. */
  categoryObjects: ListFormCategory[];
  othersName?: string;
  description: string;
  newFiles: RNFile[];
  /** Clip prepared on the phone (<= 5 MB); upload after the pick is saved. Only with `allowVideo`. */
  newVideo?: PreparedPickVideo | null;
  /** The user removed the pick's existing video. Only with `allowVideo`. */
  removeVideo?: boolean;
  location?: Location;
  /** Selected BusinessBranch id when the pick is tied to a verified business. */
  branchId?: string;
}

export interface ListItemFormInitialData {
  name?: string;
  description?: string;
  tags?: string[];
  /** Category names (not ids) — resolved against the catalog inside the form. */
  categories?: string[];
  othersName?: string;
  images?: { id: string; url: string }[];
  video?: PickVideo | null;
  location?: Location | null;
  /** Verified business id — used to restore the business + branch picker on edit. */
  businessId?: string | null;
  branchId?: string | null;
}

interface ListItemFormProps {
  visible: boolean;
  title: string;
  onCancel: () => void;
  onSubmit: (data: FormSubmitData) => void | Promise<void>;
  initialData?: ListItemFormInitialData;
  isEditing?: boolean;
  /** Stable id for the pick being edited — triggers re-hydrate when switching picks. */
  editTargetId?: string | number;
  loading?: boolean;
  /** Shows the optional one-video-per-pick control (Pick create/edit only). */
  allowVideo?: boolean;
}

function formatLocationText(location: BusinessLocation | Location): string {
  const street =
    "street_address" in location ? location.street_address?.trim() : undefined;
  if (street) {
    return [street, location.city].filter(Boolean).join(", ");
  }
  return [location.city, location.region, location.country].filter(Boolean).join(", ");
}

function toListLocation(location: BusinessLocation): Location {
  return {
    street_address: location.street_address || null,
    postal_code: location.postal_code || null,
    city: location.city,
    region: location.region,
    country: location.country,
    latitude: location.latitude,
    longitude: location.longitude,
  };
}

export function ListItemForm({
  visible,
  title,
  onCancel,
  onSubmit,
  initialData,
  isEditing = false,
  editTargetId,
  loading = false,
  allowVideo = false,
}: ListItemFormProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const contentBottomInset = FOOTER_BOTTOM_OFFSET + insets.bottom;
  const showToast = useToastStore((s) => s.show);
  const { categories: categoryCatalog } = useCategories();
  const orderedCategories = useMemo(
    () => sortOthersCategoryLast(categoryCatalog),
    [categoryCatalog],
  );

  const [nameInput, setNameInput] = useState(initialData?.name ?? "");
  const [innerTagInput, setInnerTagInput] = useState("");
  const [innerTags, setInnerTags] = useState<string[]>(initialData?.tags ?? []);
  const [notesInput, setNotesInput] = useState(initialData?.description ?? "");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [othersName, setOthersName] = useState(initialData?.othersName ?? "");
  const categoriesInitialized = useRef(false);
  const wasEditingRef = useRef(false);
  const [searchResults, setSearchResults] = useState<BusinessItemDAO[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessItemDAO | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [newItemPhotos, setNewItemPhotos] = useState<UploadedImageFile[]>([]);
  const [newVideo, setNewVideo] = useState<PreparedPickVideo | null>(null);
  const [videoRemoved, setVideoRemoved] = useState(false);
  const [isVideoPreparing, setIsVideoPreparing] = useState(false);
  const [location, setLocation] = useState<Location | null>(initialData?.location ?? null);
  const [localExistingImages, setLocalExistingImages] = useState<{ id: string; url: string }[]>(
    () =>
      initialData?.images?.map((im) => ({
        id: im.id,
        url: resolveImageUrl(im.url) ?? im.url,
      })) ?? [],
  );
  const [showDeleteImageModal, setShowDeleteImageModal] = useState(false);
  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<string | null>(null);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestIdRef = useRef(0);
  const restoreRequestIdRef = useRef(0);
  const nameInputRef = useRef(nameInput);
  nameInputRef.current = nameInput;
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollYRef = useRef(0);
  const { height: windowHeight } = useWindowDimensions();
  // Library `height` is 0 when closed and negative when the keyboard is open.
  const { height: keyboardHeightSV } = useReanimatedKeyboardAnimation();

  const scrollHeightStyle = useAnimatedStyle(() => {
    const keyboardPadding = visible ? -keyboardHeightSV.value : 0;
    const height = Math.min(
      windowHeight * 0.75 - 100,
      Math.max(windowHeight - keyboardPadding - FORM_CHROME, 200),
    );
    return { height };
  });

  const clearBusinessSelection = useCallback(() => {
    setSelectedBusiness(null);
    setSelectedBranchId(null);
  }, []);

  const applyFormFields = useCallback((data?: ListItemFormInitialData) => {
    setNameInput(data?.name ?? "");
    setInnerTagInput("");
    setInnerTags(data?.tags ?? []);
    setNotesInput(data?.description ?? "");
    setOthersName(data?.othersName ?? "");
    setSelectedCategoryIds([]);
    setSearchResults([]);
    setIsSearching(false);
    setShowSearchResults(false);
    setSelectedBusiness(null);
    setSelectedBranchId(data?.branchId ?? null);
    setNewItemPhotos([]);
    setNewVideo(null);
    setVideoRemoved(false);
    setLocation(data?.location ?? null);
    setLocalExistingImages(
      data?.images?.map((im) => ({
        id: im.id,
        url: resolveImageUrl(im.url) ?? im.url,
      })) ?? [],
    );
    setShowDeleteImageModal(false);
    setPendingDeleteImageId(null);
    categoriesInitialized.current = false;
  }, []);

  const resetToEmpty = useCallback(() => {
    applyFormFields(undefined);
  }, [applyFormFields]);

  const hydrateFromInitialData = useCallback(
    (data?: ListItemFormInitialData) => {
      applyFormFields(data);
    },
    [applyFormFields],
  );

  const restoreVerifiedBusiness = useCallback(async (data?: ListItemFormInitialData) => {
    const businessId = data?.businessId;
    const name = data?.name?.trim();
    if (!businessId && !name) return;
    const requestId = ++restoreRequestIdRef.current;
    try {
      const response = await businessService.searchBusiness({
        query: name || "",
        match: "name",
      });
      if (requestId !== restoreRequestIdRef.current) return;
      const results = response.data?.data ?? [];
      const match =
        results.find((business) => business.id === businessId) ??
        results.find((business) => business.name === name);
      if (!match) return;
      setSelectedBusiness(match);
      const branches = match.branches ?? [];
      const wanted = data?.branchId;
      if (wanted && branches.some((branch) => branch.id === wanted)) {
        setSelectedBranchId(wanted);
      } else if (branches.length === 1) {
        setSelectedBranchId(branches[0]!.id);
      }
    } catch {
      // Keep the form usable without the verified-business chrome.
    }
  }, []);

  // Edit: always re-hydrate on open / when switching picks.
  // Create: preserve in-progress draft on reopen; clear only when leaving edit
  // mode for a fresh create (so edit leftovers don't leak into create).
  useEffect(() => {
    if (!visible) return;

    if (isEditing) {
      hydrateFromInitialData(initialData);
      wasEditingRef.current = true;
      void restoreVerifiedBusiness(initialData);
      return;
    }

    if (wasEditingRef.current) {
      resetToEmpty();
      wasEditingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate only on open / edit target change
  }, [visible, isEditing, editTargetId]);

  const lockScrollPosition = useCallback(() => {
    const y = scrollYRef.current;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y, animated: false });
    });
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  const searchBusiness = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSearchResults([]);
        setShowSearchResults(false);
        setIsSearching(false);
        clearBusinessSelection();
        return;
      }
      const requestId = ++searchRequestIdRef.current;
      setIsSearching(true);
      try {
        const response = await businessService.searchBusiness({ query, match: "name" });
        if (requestId !== searchRequestIdRef.current) return;
        if (query.trim() !== nameInputRef.current.trim()) return;
        const results = response.data?.data ?? [];
        setSearchResults(results);
        setShowSearchResults(results.length > 0);
      } catch {
        if (requestId !== searchRequestIdRef.current) return;
        setSearchResults([]);
        setShowSearchResults(false);
      } finally {
        if (requestId === searchRequestIdRef.current) {
          setIsSearching(false);
        }
      }
    },
    [clearBusinessSelection],
  );

  useEffect(() => {
    if (selectedBusiness && nameInput === selectedBusiness.name) {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      setShowSearchResults(false);
      setIsSearching(false);
      return;
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      void searchBusiness(nameInput);
    }, 300);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [nameInput, searchBusiness, selectedBusiness]);

  // The API/store only give us category names (not ids) — resolve them against the
  // category catalog once it loads so the right chips show as selected.
  // Re-runs when the modal opens (visible) after the hydrate effect clears
  // categoriesInitialized.
  useEffect(() => {
    if (!visible || categoriesInitialized.current || categoryCatalog.length === 0) return;
    const initialCategoryNames = initialData?.categories ?? [];
    const matchedIds = initialCategoryNames
      .map((name) => categoryCatalog.find((c) => c.name.toLowerCase() === name.toLowerCase())?.id)
      .filter((id): id is string => Boolean(id));
    setSelectedCategoryIds(matchedIds);
    categoriesInitialized.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialData read on open / catalog load only
  }, [categoryCatalog, visible]);

  const selectedCategories = categoryCatalog.filter((c) => selectedCategoryIds.includes(c.id));
  const isOthersSelected = hasOthersCategory(selectedCategories);
  const suggestedVibes = getSuggestedVibes(selectedCategories);

  const suggestListDescription = useSuggestListDescription();
  const { data: aiQuota } = useAiWritingQuota();
  const descriptionAi = useAiTextAssist({
    value: notesInput,
    onChange: setNotesInput,
    maxLength: DESCRIPTION_MAX_LENGTH,
    request: async (text) =>
      (
        await suggestListDescription.mutateAsync({
          kind: "pick",
          text,
          context: {
            name: nameInput.trim(),
            categories: selectedCategories.map((c) => c.name),
            tags: innerTags,
            location: resolvedBusinessLocation ?? location,
          },
        })
      ).description,
    remaining: aiQuota?.remaining ?? null,
    // With no text there is nothing to polish: the business name is the only basis to write from.
    blockedReason:
      !notesInput.trim() && !nameInput.trim() ? t("common.ai.needBusinessName") : null,
  });

  const noteWordCount = notesInput.trim() ? notesInput.trim().split(/\s+/).length : 0;

  const branches = selectedBusiness?.branches ?? [];
  const requiresBranchSelection = branches.length > 1;
  const hasBusinessLocation =
    Boolean(selectedBusiness?.location) || branches.length > 0;

  const resolvedBusinessLocation = useMemo((): Location | null => {
    if (!selectedBusiness) return null;

    if (branches.length > 0) {
      const branch =
        branches.find((b) => b.id === selectedBranchId) ??
        (branches.length === 1 ? branches[0] : undefined);
      return branch ? toListLocation(branch.location) : null;
    }

    if (selectedBusiness.location) {
      return toListLocation(selectedBusiness.location);
    }

    return null;
  }, [selectedBusiness, selectedBranchId, branches]);

  const resolvedLocationDisplay = resolvedBusinessLocation
    ? formatLocationText(resolvedBusinessLocation)
    : "";

  const handleBusinessSelect = (business: BusinessItemDAO) => {
    setSelectedBusiness(business);
    setNameInput(business.name);
    setShowSearchResults(false);
    setSearchResults([]);

    const businessBranches = business.branches ?? [];
    if (businessBranches.length === 1) {
      setSelectedBranchId(businessBranches[0]!.id);
    } else {
      setSelectedBranchId(null);
    }
  };

  const handleAddInnerTag = () => {
    const trimmed = innerTagInput.trim();
    if (trimmed && !innerTags.includes(trimmed)) {
      setInnerTags([...innerTags, trimmed]);
      setInnerTagInput("");
    }
  };

  const appendNewPickFiles = (files: RNFile[]) => {
    if (!files.length) return;
    setNewItemPhotos((prev) => [...prev, ...files.map((file) => ({ uri: file.uri, file }))]);
  };

  const confirmDeleteExistingImage = async () => {
    if (!pendingDeleteImageId) return;
    const imageId = pendingDeleteImageId;
    setIsDeletingImage(true);
    try {
      const { error } = await listService.deleteListImage(imageId);
      if (error) {
        showToast({ type: "error", message: error.message ?? t("profile.picks.deletePhotoError") });
        return;
      }
      setLocalExistingImages((prev) => prev.filter((im) => im.id !== imageId));
      setShowDeleteImageModal(false);
      setPendingDeleteImageId(null);
    } finally {
      setIsDeletingImage(false);
    }
  };

  const locationDisplayValue = location
    ? location.street_address?.trim() ||
      [location.city, location.region, location.country].filter(Boolean).join(", ")
    : "";

  const branchSelectionMissing = requiresBranchSelection && !selectedBranchId;

  const handleSubmit = async () => {
    if (submittingRef.current || loading || isVideoPreparing) return;
    if (!nameInput.trim()) {
      showToast({ type: "error", message: t("profile.picks.businessRequired") });
      return;
    }
    if (selectedCategoryIds.length === 0) {
      showToast({ type: "error", message: t("profile.picks.categoryRequired") });
      return;
    }
    if (isOthersSelected && !othersName.trim()) {
      showToast({ type: "error", message: t("profile.picks.othersNameRequired") });
      return;
    }
    if (branchSelectionMissing) {
      showToast({ type: "error", message: t("profile.picks.branchRequired") });
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    // Drop the keyboard before the modal closes / the screen navigates away (iOS teardown race).
    Keyboard.dismiss();
    try {
      await Promise.resolve(
        onSubmit({
          businessId: selectedBusiness ? selectedBusiness.id : "",
          unverifiedBusiness: selectedBusiness ? undefined : nameInput.trim(),
          displayName: nameInput.trim(),
          tags: innerTags,
          categories: selectedCategoryIds,
          categoryObjects: selectedCategories.map((c) => ({ id: c.id, name: c.name })),
          othersName: isOthersSelected ? othersName.trim() : undefined,
          description: notesInput.trim(),
          newFiles: newItemPhotos.map((p) => p.file),
          ...(allowVideo ? { newVideo, removeVideo: videoRemoved } : {}),
          location: resolvedBusinessLocation ?? location ?? undefined,
          branchId: selectedBranchId ?? undefined,
        }),
      );
      if (!isEditing) {
        resetToEmpty();
      }
    } catch {
      // Caller already surfaced the error; keep create draft intact.
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={onCancel}
      title={title}
      position="bottom"
      avoidKeyboard={false}
      footer={
        <LocalNotesButton
          label={isEditing ? t("common.save") : t("profile.picks.savePick")}
          onPress={() => void handleSubmit()}
          variant="dark"
          disabled={isPickSaveDisabled({
            name: nameInput,
            categoryCount: selectedCategoryIds.length,
            branchSelectionMissing,
            loading,
            isSubmitting,
            isVideoPreparing,
          })}
          loading={loading || isSubmitting}
        />
      }
    >
      <Reanimated.View style={scrollHeightStyle}>
        <KeyboardAwareScrollView
          ref={scrollRef}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          bottomOffset={contentBottomInset}
          contentContainerStyle={{ paddingBottom: contentBottomInset }}
        >
          <View className="gap-4 pb-6">
          <View className="relative">
            <TextInput
              label={t("profile.picks.nameLabel")}
              placeholder={t("profile.picks.namePlaceholder")}
              value={nameInput}
              maxLength={80}
              onChangeText={(value) => {
                setNameInput(value);
                if (selectedBusiness && value !== selectedBusiness.name) {
                  clearBusinessSelection();
                }
              }}
              onFocus={() => {
                if (
                  !selectedBusiness &&
                  nameInput.trim() &&
                  searchResults.length > 0
                ) {
                  setShowSearchResults(true);
                }
                lockScrollPosition();
              }}
            />
            {!selectedBusiness && showSearchResults && searchResults.length > 0 && (
              <View className="mt-1 max-h-48 rounded-lg border border-gray-200 dark:border-dk-border bg-card dark:bg-dk-card overflow-hidden">
                {isSearching ? (
                  <View className="px-4 py-3">
                    <ActivityIndicator size="small" color="#1A1714" />
                  </View>
                ) : (
                  searchResults.map((business) => (
                    <Pressable
                      key={business.id}
                      onPress={() => handleBusinessSelect(business)}
                      className="px-4 py-2 border-b border-gray-100 dark:border-dk-border cursor-pointer"
                    >
                      <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                        {business.name}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>
            )}
          </View>

          <View>
            <FieldLabel label={t("profile.picks.categoryLabel")} required />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {orderedCategories.map((category) => (
                  <CategoryChip
                    key={category.id}
                    label={category.name}
                    isSelected={selectedCategoryIds.includes(category.id)}
                    onPress={() => {
                      const isSelected = selectedCategoryIds.includes(category.id);
                      if (
                        !isSelected &&
                        selectedCategoryIds.length >= MAX_SELECTED_CATEGORIES
                      ) {
                        showToast({
                          type: "error",
                          message: t("profile.picks.categoryMax", {
                            max: MAX_SELECTED_CATEGORIES,
                          }),
                        });
                        return;
                      }
                      const next = isSelected
                        ? selectedCategoryIds.filter((id) => id !== category.id)
                        : [...selectedCategoryIds, category.id];
                      setSelectedCategoryIds(next);
                      const stillHasOthers = hasOthersCategory(
                        categoryCatalog.filter((c) => next.includes(c.id)),
                      );
                      if (!stillHasOthers) setOthersName("");
                    }}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          {isOthersSelected ? (
            <TextInput
              label={t("profile.picks.othersCategoryLabel")}
              placeholder={t("profile.picks.othersCategoryPlaceholder")}
              value={othersName}
              onChangeText={setOthersName}
            />
          ) : null}

          <TextInput
            label={t("profile.picks.descriptionLabel")}
            placeholder={t("profile.picks.descriptionPlaceholder")}
            value={notesInput}
            maxLength={DESCRIPTION_MAX_LENGTH}
            multiline
            onChangeText={setNotesInput}
            onFocus={lockScrollPosition}
            ai={descriptionAi}
            enableVoice
          />
          <Text className="text-xs text-gray-500 dark:text-dk-muted -mt-2">
            {noteWordCount} / 25 {t("profile.picks.words")}
          </Text>

          {requiresBranchSelection ? (
            <View>
              <FieldLabel label={t("profile.picks.selectBranch")} required />
              <View className="mt-1 rounded-lg border border-gray-200 dark:border-dk-border overflow-hidden">
                {branches.map((branch) => {
                  const isSelected = selectedBranchId === branch.id;
                  return (
                    <Pressable
                      key={branch.id}
                      onPress={() => setSelectedBranchId(branch.id)}
                      className={`px-4 py-2 border-b border-gray-100 dark:border-dk-border cursor-pointer ${
                        isSelected ? "bg-soft dark:bg-dk-elevated" : "bg-card dark:bg-dk-card"
                      }`}
                    >
                      <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                        {branch.name}
                      </Text>
                      <Text className="text-xs text-gray-500 dark:text-dk-muted">
                        {formatLocationText(branch.location)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {resolvedLocationDisplay ? (
            <View>
              <FieldLabel label={t("profile.picks.businessLocationLabel")} />
              <Text className="mt-1 font-geist text-sm text-ink dark:text-dk-text">
                {resolvedLocationDisplay}
              </Text>
            </View>
          ) : !hasBusinessLocation ? (
            <LocationInput
              placeholder={t("profile.picks.locationOptional")}
              defaultValue={locationDisplayValue}
              onLocationSelected={setLocation}
            />
          ) : null}

          {suggestedVibes.length > 0 ? (
            <View>
              <FieldLabel label={t("profile.picks.suggestedVibes")} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {suggestedVibes.map((vibe) => (
                    <CategoryChip
                      key={vibe}
                      label={vibe}
                      isSelected={hasVibeTag(innerTags, vibe)}
                      onPress={() =>
                        setInnerTags((prev) => toggleVibeTag(prev, vibe))
                      }
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : null}

          <Tags
            innerTags={innerTags}
            innerTagInput={innerTagInput}
            onInnerTagInputChange={setInnerTagInput}
            onAddInnerTag={handleAddInnerTag}
            onRemoveInnerTag={(tag) => setInnerTags(innerTags.filter((t) => t !== tag))}
          />

          <ImageUploadField
            label={t("profile.picks.photos")}
            required={false}
            maxFiles={DEFAULT_MAX_IMAGE_FILES}
            allowsMultipleSelection
            existingImages={localExistingImages}
            onRemoveExisting={
              isEditing
                ? (id) => {
                    setPendingDeleteImageId(id);
                    setShowDeleteImageModal(true);
                  }
                : undefined
            }
            newFiles={newItemPhotos}
            onAppendNewFiles={appendNewPickFiles}
            onRemoveNewAt={(index) =>
              setNewItemPhotos((prev) => prev.filter((_, i) => i !== index))
            }
          />

          {allowVideo ? (
            <PickVideoField
              existingVideo={videoRemoved ? null : initialData?.video}
              newVideo={newVideo}
              onPrepared={(video) => {
                setNewVideo(video);
                // Replacing: the saved video is swapped out on save.
                setVideoRemoved(false);
              }}
              onRemove={() => {
                if (newVideo) {
                  setNewVideo(null);
                } else {
                  setVideoRemoved(true);
                }
              }}
              disabled={isSubmitting || loading}
              onPreparingChange={setIsVideoPreparing}
            />
          ) : null}

          {selectedBusiness && (
            <View className="flex-row items-center gap-2 rounded-md bg-blue-50 dark:bg-blue-950/30 px-3 py-2">
              <CheckCircle size={16} color="#2563EB" />
              <Text className="text-sm text-blue-700 dark:text-blue-300">
                {t("profile.picks.verifiedBusiness", { name: selectedBusiness.name })}
              </Text>
            </View>
          )}
          </View>
        </KeyboardAwareScrollView>
      </Reanimated.View>

      <ConfirmDeleteModal
        visible={showDeleteImageModal}
        onClose={() => {
          if (!isDeletingImage) {
            setShowDeleteImageModal(false);
            setPendingDeleteImageId(null);
          }
        }}
        onConfirm={() => void confirmDeleteExistingImage()}
        isLoading={isDeletingImage}
        title={t("profile.picks.deletePhotoTitle")}
        message={t("profile.picks.deletePhotoMessage")}
      />
    </Modal>
  );
}
