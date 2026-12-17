import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui/PageHeader";
import { BottomWrapper } from "@/components/ui/BottomWrapper";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { PrivacyOptions } from "@/components/ui/PrivacyOptions";
import { TextInput } from "@/components/ui/TextInput";
import { toast } from "@/components/ui/Toast";
import { COLLECTION_VISIBILITY_OPTIONS } from "@/constants/visibility";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import {
  COLLECTION_NAME_MAX_LENGTH,
  type CollectionItemType,
  type CollectionPrivacy,
} from "@/http/collection-api/types";
import type { searchUserDAO } from "@/http/account-api/types";
import { isCollectionNameValid, normalizeCollectionName } from "@/utils/collectionName";
import { saveErrorMessage } from "@/utils/saveToast";
import { showSavedToCollectionToast } from "@/utils/savedToast";

const ITEM_TYPES: CollectionItemType[] = ["pick", "list", "business", "collection"];

/** Create-new-collection screen; with `item_type`/`item_id` params it also files that item (one call). */
export function CreateCollectionScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    item_type?: string;
    item_id?: string;
    parent_id?: string;
    parent_name?: string;
  }>();
  const { createCollection } = useCollectionMutations();

  const [name, setName] = useState("");
  const [privacy, setPrivacy] = useState<CollectionPrivacy>("Private");
  const [users, setUsers] = useState<searchUserDAO[]>([]);

  const itemType = ITEM_TYPES.find((type) => type === params.item_type);
  const itemId = params.item_id;
  const parentId = params.parent_id;
  const parentName = params.parent_name;
  const canSave =
    isCollectionNameValid(name) &&
    (privacy !== "Specific People" || users.length > 0) &&
    !createCollection.isPending;

  const handleSave = async () => {
    if (!canSave) return;
    const trimmed = normalizeCollectionName(name);
    try {
      await createCollection.mutateAsync({
        name: trimmed,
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
    router.back();
    if (parentId && parentName) {
      toast.success(t("collections.create.createdIn", { name: parentName }));
    } else {
      showSavedToCollectionToast(trimmed, t);
    }
  };

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-page dark:bg-dk-page">
      <PageHeader title={t("collections.create.title")} />
      <KeyboardAwareScrollView
        className="flex-1"
        bottomOffset={120}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120, gap: 24 }}
      >
        {parentId && parentName ? (
          <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
            {t("collections.create.insideLabel", { name: parentName })}
          </Text>
        ) : null}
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
      <BottomWrapper style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <LocalNotesButton
          label={t("collections.create.save")}
          onPress={() => void handleSave()}
          variant="dark"
          disabled={!canSave}
          loading={createCollection.isPending}
          className="!bg-brand !border-brand"
          textClassName="text-white"
        />
      </BottomWrapper>
    </SafeAreaView>
  );
}
