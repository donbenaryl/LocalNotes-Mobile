import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { Clock, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";

interface RecentQueryRowProps {
  query: string;
  iconColor: string;
  mutedIcon: string;
  onSelect: (query: string) => void;
  onRemove: (query: string) => void;
}

export const RecentQueryRow = memo(function RecentQueryRow({
  query,
  iconColor,
  mutedIcon,
  onSelect,
  onRemove,
}: RecentQueryRowProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-3 py-2">
      <Pressable
        onPress={() => onSelect(query)}
        className="min-w-0 flex-1 flex-row items-center gap-3"
        accessibilityRole="button"
        accessibilityLabel={query}
      >
        <Clock size={18} color={iconColor} />
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 font-geist text-base text-ink dark:text-dk-text"
        >
          {query}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => onRemove(query)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t("search.removeRecent", { query })}
        className="cursor-pointer p-1"
      >
        <X size={16} color={mutedIcon} />
      </Pressable>
    </View>
  );
});
