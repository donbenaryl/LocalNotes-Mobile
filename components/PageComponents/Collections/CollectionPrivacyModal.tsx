import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { PrivacyOptions } from "@/components/ui/PrivacyOptions";
import { COLLECTION_VISIBILITY_OPTIONS } from "@/constants/visibility";
import type { CollectionPrivacy } from "@/http/collection-api/types";
import type { searchUserDAO } from "@/http/account-api/types";
import { canSavePrivacy } from "@/utils/collectionMenu";
import { resolveSharedUsers } from "@/utils/resolveSharedUsers";

interface CollectionPrivacyModalProps {
  visible: boolean;
  privacy: CollectionPrivacy;
  /** Ids the collection is currently shared with ("Specific People"). */
  sharedWith: string[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (privacy: CollectionPrivacy, sharedWith: string[]) => void;
}

/** Privacy sheet built on the shared PrivacyOptions picker (same four values as lists). */
export function CollectionPrivacyModal({
  visible,
  privacy,
  sharedWith,
  isSaving,
  onClose,
  onSave,
}: CollectionPrivacyModalProps) {
  const { t } = useTranslation();
  const [next, setNext] = useState<CollectionPrivacy>(privacy);
  const [users, setUsers] = useState<searchUserDAO[]>([]);
  const userIds = users.map((u) => u.id);
  const canSave =
    canSavePrivacy({
      original: privacy,
      next,
      specificUserIds: userIds,
      originalUserIds: sharedWith,
    }) && !isSaving;

  // Show the people the collection is already shared with.
  const sharedKey = sharedWith.join(",");
  useEffect(() => {
    if (privacy !== "Specific People" || !sharedKey) return;
    let cancelled = false;
    void resolveSharedUsers(sharedKey.split(",")).then((resolved) => {
      if (cancelled) return;
      setUsers((prev) => {
        const have = new Set(prev.map((u) => u.id));
        return [...prev, ...resolved.filter((u) => !have.has(u.id))];
      });
    });
    return () => {
      cancelled = true;
    };
  }, [privacy, sharedKey]);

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
