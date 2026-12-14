import { Platform, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Modal } from "@/components/ui/Modal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";

interface UnfollowConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  displayName: string;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function UnfollowConfirmSheet({
  visible,
  onClose,
  displayName,
  onConfirm,
  isLoading = false,
}: UnfollowConfirmSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Edge-to-edge Android: keep content above the system navigation bar.
  const androidBottomInset =
    Platform.OS === "android" ? Math.max(0, insets.bottom - 14) : 0;

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      position="bottom"
      sheetClassName="pb-6"
    >
      <View>
        <Text className="text-center font-geist-bold text-xl text-ink dark:text-dk-text">
          {t("profile.info.unfollowTitle", { name: displayName })}
        </Text>
        <Text className="mt-2 text-center font-geist text-sm leading-5 text-gray-600 dark:text-dk-muted">
          {t("profile.info.unfollowBody")}
        </Text>

        <View className="mt-6 flex-row w-full gap-3">
          <LocalNotesButton
            label={t("profile.info.unfollowConfirm")}
            onPress={onConfirm}
            variant="danger"
            loading={isLoading}
            disabled={isLoading}
            className="flex-1"
          />
          <LocalNotesButton
            label={t("common.cancel")}
            onPress={onClose}
            variant="light"
            disabled={isLoading}
            className="flex-1"
          />
        </View>
        {androidBottomInset > 0 ? (
          <View style={{ height: androidBottomInset }} />
        ) : null}
      </View>
    </Modal>
  );
}
