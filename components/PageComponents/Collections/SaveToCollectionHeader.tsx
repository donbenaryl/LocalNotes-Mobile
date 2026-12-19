import { Pressable, Text, View } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { SheetHeader } from "@/utils/collectionSheetHeader";
import { CollectionCover } from "./CollectionCover";

interface SaveToCollectionHeaderProps {
  header: SheetHeader;
  /** Set inside an opened collection; shows a back button that returns to the parent level. */
  onBack?: () => void;
}

/** Sheet header: optional back button, collection thumbnail (inner levels only), title and subtitle. */
export function SaveToCollectionHeader({ header, onBack }: SaveToCollectionHeaderProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  return (
    <View className="mb-4 flex-row items-center gap-3">
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t("collections.move.back")}
          hitSlop={8}
          className="h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 active:opacity-70 dark:bg-dk-elevated"
        >
          <ChevronLeft size={20} color={iconColor} />
        </Pressable>
      ) : null}
      {header.kind === "collection" ? (
        <CollectionCover
          images={header.images}
          title={header.subtitle}
          variant="sheet"
        />
      ) : null}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="font-geist-bold text-xl text-gray-900 dark:text-dk-text"
        >
          {t("collections.sheet.title")}
        </Text>
        {header.subtitle ? (
          <Text
            numberOfLines={1}
            className="font-geist text-sm text-gray-500 dark:text-dk-muted"
          >
            {header.subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
