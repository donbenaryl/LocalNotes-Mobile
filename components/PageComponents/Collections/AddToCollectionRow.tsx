import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { NoImage } from "@/components/ui/NoImage";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { CollectionCover } from "./CollectionCover";

export interface AddCandidateRow {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  /** Collections show their mosaic cover instead of a single image. */
  coverImages?: readonly (string | null)[] | null;
}

interface AddToCollectionRowProps {
  row: AddCandidateRow;
  adding: boolean;
  disabled: boolean;
  onAdd: (id: string) => void;
}

/** Compact saved-item row for the "add to collection" sheet: thumbnail, text and a + button. */
export function AddToCollectionRow({ row, adding, disabled, onAdd }: AddToCollectionRowProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const uri = resolveImageUrl(row.imageUrl);

  return (
    <View className="flex-row items-center gap-3 py-2.5">
      {row.coverImages !== undefined ? (
        <CollectionCover images={row.coverImages} title={row.title} variant="sheet" />
      ) : (
        <View className="h-14 w-14 overflow-hidden rounded-xl bg-gray-100 dark:bg-dk-elevated">
          {uri ? (
            <Image source={{ uri }} style={{ width: 56, height: 56 }} contentFit="cover" />
          ) : (
            <NoImage />
          )}
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="font-geist-semibold text-[15px] text-ink dark:text-dk-text"
        >
          {row.title}
        </Text>
        {row.subtitle ? (
          <Text
            numberOfLines={1}
            className="font-geist text-xs text-gray-500 dark:text-dk-muted"
          >
            {row.subtitle}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={() => onAdd(row.id)}
        disabled={disabled || adding}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || adding }}
        accessibilityLabel={t("collections.add.addA11y", { name: row.title })}
        className="h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-gray-100 dark:bg-dk-elevated"
      >
        {adding ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : (
          <Plus size={20} color={iconColor} strokeWidth={2.5} />
        )}
      </Pressable>
    </View>
  );
}
