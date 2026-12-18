import { Pressable, Text } from "react-native";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";

interface CreateCollectionRowProps {
  onPress: () => void;
}

/** First row of the sheet: dashed "New collection" button. */
export function CreateCollectionRow({ onPress }: CreateCollectionRowProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="mb-3 flex-row cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-gray-300 px-5 py-5 active:opacity-70 dark:border-dk-border"
    >
      <Plus size={22} color={iconColor} />
      <Text className="font-geist-semibold text-lg text-ink dark:text-dk-text">
        {t("collections.sheet.createTitle")}
      </Text>
    </Pressable>
  );
}
