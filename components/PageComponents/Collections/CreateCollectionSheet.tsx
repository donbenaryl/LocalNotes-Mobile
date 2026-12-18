import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { TextInputInstance } from "react-native";
import { useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Modal } from "@/components/ui/Modal";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { PrivacyOptions } from "@/components/ui/PrivacyOptions";
import { TextInput } from "@/components/ui/TextInput";
import { toast } from "@/components/ui/Toast";
import { COLLECTION_VISIBILITY_OPTIONS } from "@/constants/visibility";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import {
  COLLECTION_DESCRIPTION_MAX_LENGTH,
  COLLECTION_NAME_MAX_LENGTH,
  type CollectionPrivacy,
} from "@/http/collection-api/types";
import type { searchUserDAO } from "@/http/account-api/types";
import {
  canSaveCollection,
  normalizeCollectionDescription,
  normalizeCollectionName,
} from "@/utils/collectionName";
import type { CreateCollectionRequest } from "@/stores/useCreateCollectionStore";
import { saveErrorMessage } from "@/utils/saveToast";
import { showSavedToCollectionToast } from "@/utils/savedToast";

/** Clears the footer Save button when scrolling to the last field. */
const FOOTER_CONTENT_PAD = 24;
const FOOTER_BOTTOM_OFFSET = 24;
const SHEET_HEIGHT_RATIO = 0.7;
/** Lets the sheet finish sliding in before the keyboard opens, so the scroll view measures the settled layout. */
const FOCUS_DELAY_MS = 350;

interface CreateCollectionSheetProps {
  /** Open request; null keeps the sheet closed. */
  request: CreateCollectionRequest | null;
  onClose: () => void;
  /** Fires after a successful create, before the sheet closes. */
  onCreated?: (request: CreateCollectionRequest) => (() => void) | void;
}

/** Create-new-collection sheet; with `itemType`/`itemId` it also files that item (one call). */
export function CreateCollectionSheet({ request, onClose, onCreated }: CreateCollectionSheetProps) {
  const { t } = useTranslation();
  const { createCollection } = useCollectionMutations();
  const visible = request !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState<CollectionPrivacy>("Private");
  const [users, setUsers] = useState<searchUserDAO[]>([]);
  const nameInputRef = useRef<TextInputInstance>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelCreatedRef = useRef<(() => void) | null>(null);

  const clearFocusTimer = () => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = null;
  };

  useEffect(() => {
    if (!visible) return;
    return clearFocusTimer;
  }, [visible]);

  useEffect(() => () => cancelCreatedRef.current?.(), []);

  const handleShow = () => {
    clearFocusTimer();
    focusTimerRef.current = setTimeout(() => nameInputRef.current?.focus(), FOCUS_DELAY_MS);
  };

  /** Every close path clears the form, so the next opening starts blank. */
  const handleClose = () => {
    setName("");
    setDescription("");
    setPrivacy("Private");
    setUsers([]);
    onClose();
  };

  const { itemType, itemId, parentId, parentName } = request ?? {};
  const canSave = canSaveCollection({
    name,
    privacy,
    sharedCount: users.length,
    pending: createCollection.isPending,
  });

  const handleSave = async () => {
    if (!canSave) return;
    const trimmed = normalizeCollectionName(name);
    const trimmedDescription = normalizeCollectionDescription(description);
    try {
      await createCollection.mutateAsync({
        name: trimmed,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        privacy,
        shared_with: privacy === "Specific People" ? users.map((u) => u.id) : [],
        ...(parentId ? { parent: parentId } : {}),
        ...(itemType && itemId ? { item_type: itemType, item_id: itemId } : {}),
      });
    } catch (error) {
      // Keep the form state so the user can fix the name and retry.
      toast.error(
        error instanceof Error ? saveErrorMessage(error, t("collections.errors.create")) : t("collections.errors.create"),
      );
      return;
    }
    handleClose();
    cancelCreatedRef.current?.();
    cancelCreatedRef.current = (request && onCreated?.(request)) || null;
    if (parentId && parentName) {
      toast.success(t("collections.create.createdIn", { name: parentName }));
    } else {
      showSavedToCollectionToast(trimmed, t);
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={handleClose}
      onShow={handleShow}
      position="bottom"
      title={t("collections.create.title")}
      sheetHeightRatio={SHEET_HEIGHT_RATIO}
      avoidKeyboard={false}
      footer={
        <LocalNotesButton
          label={t("collections.create.save")}
          onPress={() => void handleSave()}
          variant="dark"
          disabled={!canSave}
          loading={createCollection.isPending}
          className="!bg-brand !border-brand"
          textClassName="text-white"
        />
      }
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAwareScrollView
          className="flex-1"
          bottomOffset={FOOTER_BOTTOM_OFFSET}
          contentContainerStyle={{ paddingBottom: FOOTER_CONTENT_PAD, gap: 24 }}
        >
          {parentId && parentName ? (
            <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
              {t("collections.create.insideLabel", { name: parentName })}
            </Text>
          ) : null}
          <View>
            <FieldLabel label={t("collections.create.nameLabel")} required />
            <TextInput
              ref={nameInputRef}
              placeholder={t("collections.create.namePlaceholder")}
              value={name}
              onChangeText={setName}
              maxLength={COLLECTION_NAME_MAX_LENGTH}
            />
            <Text className="mt-1 text-right font-geist text-xs text-gray-500 dark:text-dk-muted">
              {t("collections.create.nameCounter", {
                count: name.length,
                max: COLLECTION_NAME_MAX_LENGTH,
              })}
            </Text>
          </View>
          <View>
            <FieldLabel label={t("collections.create.descriptionLabel")} />
            <TextInput
              placeholder={t("collections.create.descriptionPlaceholder")}
              value={description}
              onChangeText={setDescription}
              maxLength={COLLECTION_DESCRIPTION_MAX_LENGTH}
              multiline
            />
            <Text className="mt-1 text-right font-geist text-xs text-gray-500 dark:text-dk-muted">
              {t("collections.create.descriptionCounter", {
                count: description.length,
                max: COLLECTION_DESCRIPTION_MAX_LENGTH,
              })}
            </Text>
          </View>
          <View>
            <FieldLabel label={t("collections.create.privacyLabel")} />
            <PrivacyOptions
              value={privacy}
              onChange={setPrivacy}
              selectedUsers={users}
              onSelectedUsersChange={setUsers}
              options={COLLECTION_VISIBILITY_OPTIONS}
            />
          </View>
        </KeyboardAwareScrollView>
      </GestureHandlerRootView>
    </Modal>
  );
}
