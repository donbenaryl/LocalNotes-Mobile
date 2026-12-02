import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import type { SharedRecipientDAO } from "@/http/account-api/types";

interface SharedByRowProps {
  sharer: SharedRecipientDAO;
  onRemove: () => void;
}

export function SharedByRow({ sharer, onRemove }: SharedByRowProps) {
  const { t } = useTranslation();
  const name = sharer.username?.trim() || t("common.user");

  return (
    <View className="mt-2 flex-row items-center gap-2 px-1">
      <Avatar name={name} src={sharer.profile_image ?? undefined} size="xs2" />
      <Text
        numberOfLines={1}
        className="flex-1 font-geist text-xs text-gray-500 dark:text-dk-muted"
      >
        {t("saved.sharedWithMe.sharedByOne", { name })}
      </Text>
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t("saved.sharedWithMe.remove")}
        className="cursor-pointer flex-row items-center gap-1 px-1 py-1"
      >
        <Trash2 size={12} color="#DC2626" />
        <Text className="font-geist-medium text-xs text-red-600">
          {t("saved.sharedWithMe.remove")}
        </Text>
      </Pressable>
    </View>
  );
}
