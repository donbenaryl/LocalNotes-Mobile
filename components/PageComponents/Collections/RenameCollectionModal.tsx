import { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { TextInput } from "@/components/ui/TextInput";
import { COLLECTION_NAME_MAX_LENGTH } from "@/http/collection-api/types";
import { isCollectionNameValid, normalizeCollectionName } from "@/utils/collectionName";

interface RenameCollectionModalProps {
  visible: boolean;
  initialName: string;
  isSaving: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
}

/** Rename sheet; same 1 to 30 character rule as the create screen. */
export function RenameCollectionModal({
  visible,
  initialName,
  isSaving,
  onClose,
  onSave,
}: RenameCollectionModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const trimmed = normalizeCollectionName(name);
  const canSave = isCollectionNameValid(name) && trimmed !== initialName && !isSaving;

  return (
    <Modal visible={visible} onClose={onClose} position="bottom" title={t("collections.rename.title")}>
      <View className="gap-2">
        <TextInput
          placeholder={t("collections.create.namePlaceholder")}
          value={name}
          onChangeText={setName}
          maxLength={COLLECTION_NAME_MAX_LENGTH}
          autoFocus
        />
        <Text className="text-right font-geist text-xs text-gray-500 dark:text-dk-muted">
          {t("collections.create.nameCounter", {
            count: name.length,
            max: COLLECTION_NAME_MAX_LENGTH,
          })}
        </Text>
        <LocalNotesButton
          label={t("collections.rename.save")}
          onPress={() => onSave(trimmed)}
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
