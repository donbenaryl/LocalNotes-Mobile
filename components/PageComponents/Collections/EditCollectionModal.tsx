import { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { TextInput } from "@/components/ui/TextInput";
import {
  COLLECTION_DESCRIPTION_MAX_LENGTH,
  COLLECTION_NAME_MAX_LENGTH,
} from "@/http/collection-api/types";
import {
  canSaveCollectionEdit,
  normalizeCollectionDescription,
  normalizeCollectionName,
} from "@/utils/collectionName";

export interface EditCollectionValues {
  name: string;
  description: string;
}

interface EditCollectionModalProps {
  visible: boolean;
  initialName: string;
  initialDescription: string;
  isSaving: boolean;
  onClose: () => void;
  onSave: (values: EditCollectionValues) => void;
}

/** Edit sheet for a collection's title (1 to 30 characters) and description (optional). */
export function EditCollectionModal({
  visible,
  initialName,
  initialDescription,
  isSaving,
  onClose,
  onSave,
}: EditCollectionModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const canSave = canSaveCollectionEdit({
    name,
    description,
    initialName,
    initialDescription,
    pending: isSaving,
  });

  return (
    <Modal visible={visible} onClose={onClose} position="bottom" title={t("collections.edit.title")}>
      <View className="gap-3">
        <View>
          <FieldLabel label={t("collections.create.nameLabel")} required />
          <TextInput
            placeholder={t("collections.create.namePlaceholder")}
            value={name}
            onChangeText={setName}
            maxLength={COLLECTION_NAME_MAX_LENGTH}
            autoFocus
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
        <LocalNotesButton
          label={t("collections.edit.save")}
          onPress={() =>
            onSave({
              name: normalizeCollectionName(name),
              description: normalizeCollectionDescription(description),
            })
          }
          variant="dark"
          disabled={!canSave}
          loading={isSaving}
          className="mt-2 !bg-brand !border-brand"
          textClassName="text-white"
        />
      </View>
    </Modal>
  );
}
