import { Pressable, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";

interface CreateCollectionRowProps {
  onPress: () => void;
}

/** Last row of the sheet: "Create new collection". */
export function CreateCollectionRow({ onPress }: CreateCollectionRowProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row cursor-pointer items-center gap-3 py-2.5 active:opacity-70"
    >
      <View className="h-14 w-14 items-center justify-center rounded-xl bg-gray-100 dark:bg-dk-elevated">
        <Plus size={24} color={iconColor} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-geist-semibold text-[15px] text-ink dark:text-dk-text">
          {t("collections.sheet.createTitle")}
        </Text>
        <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
          {t("collections.sheet.createSubtitle")}
        </Text>
      </View>
    </Pressable>
  );
}
