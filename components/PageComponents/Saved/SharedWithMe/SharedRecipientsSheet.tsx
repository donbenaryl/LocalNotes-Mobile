import { Platform, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PeopleCard } from "@/components/PageComponents/People/PeopleCard";
import { Modal } from "@/components/ui/Modal";
import type { SharedRecipientDAO } from "@/http/account-api/types";
import {
  getAndroidSheetBottomInset,
  recipientToPerson,
} from "@/utils/sharedRecipients";
import { withViewOrigin } from "@/utils/viewTracking";

const SHEET_MAX_HEIGHT_RATIO = 0.7;

interface SharedRecipientsSheetProps {
  visible: boolean;
  recipients: SharedRecipientDAO[];
  onClose: () => void;
}

export function SharedRecipientsSheet({
  visible,
  recipients,
  onClose,
}: SharedRecipientsSheetProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomInset = getAndroidSheetBottomInset(Platform.OS, insets.bottom);

  const openProfile = (id: string) => {
    onClose();
    router.push(withViewOrigin(`/profile/${id}`, "other") as never);
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      position="bottom"
      title={t("saved.sharedWithMe.sharedWithSheetTitle", {
        count: recipients.length,
      })}
      sheetMaxHeightRatio={SHEET_MAX_HEIGHT_RATIO}
      sheetClassName="pb-0"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 + bottomInset }}
      >
        <View className="gap-3">
          {recipients.map((recipient) => (
            <PeopleCard
              key={recipient.id}
              data={recipientToPerson(recipient, t("common.user"))}
              onPress={() => openProfile(recipient.id)}
            />
          ))}
        </View>
      </ScrollView>
    </Modal>
  );
}
