import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { PrivacyOptions } from "@/components/ui/PrivacyOptions";
import { COLLECTION_VISIBILITY_OPTIONS } from "@/constants/visibility";
import type { CollectionPrivacy } from "@/http/collection-api/types";
import type { searchUserDAO } from "@/http/account-api/types";
import { canSavePrivacy } from "@/utils/collectionMenu";

interface CollectionPrivacyModalProps {
  visible: boolean;
  privacy: CollectionPrivacy;
  isSaving: boolean;
  onClose: () => void;
  onSave: (privacy: CollectionPrivacy, sharedWith: string[]) => void;
}

/** Privacy sheet built on the shared PrivacyOptions picker (same four values as lists). */
export function CollectionPrivacyModal({
  visible,
  privacy,
  isSaving,
  onClose,
  onSave,
}: CollectionPrivacyModalProps) {
  const { t } = useTranslation();
  const [next, setNext] = useState<CollectionPrivacy>(privacy);
  const [users, setUsers] = useState<searchUserDAO[]>([]);
  const userIds = users.map((u) => u.id);
  const canSave =
    canSavePrivacy({ original: privacy, next, specificUserIds: userIds }) && !isSaving;

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      position="bottom"
      title={t("collections.privacy.title")}
      sheetMaxHeightRatio={0.85}
    >
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="gap-4 pb-2">
          <PrivacyOptions
            value={next}
            onChange={setNext}
            selectedUsers={users}
            onSelectedUsersChange={setUsers}
            options={COLLECTION_VISIBILITY_OPTIONS}
          />
          <LocalNotesButton
            label={t("collections.privacy.save")}
            onPress={() => onSave(next, next === "Specific People" ? userIds : [])}
            variant="dark"
            disabled={!canSave}
            loading={isSaving}
            className="!bg-brand !border-brand"
            textClassName="text-white"
          />
        </View>
      </ScrollView>
    </Modal>
  );
}
