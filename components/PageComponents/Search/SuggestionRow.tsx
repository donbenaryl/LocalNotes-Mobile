import { memo } from "react";
import { Pressable, Text } from "react-native";
import { Search } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import type { SearchSuggestion } from "@/constants/searchSuggestions";
import { reasonKeyForSource } from "@/utils/searchDropdownLayout";

interface SuggestionRowProps {
  row: SearchSuggestion;
  iconColor: string;
  onSelect: (query: string) => void;
}

export const SuggestionRow = memo(function SuggestionRow({
  row,
  iconColor,
  onSelect,
}: SuggestionRowProps) {
  const { t } = useTranslation();
  const reasonKey = reasonKeyForSource(row.source);
  const reason = reasonKey ? t(reasonKey, { city: row.city ?? "" }) : "";

  return (
    <Pressable
      onPress={() => onSelect(row.label)}
      accessibilityRole="button"
      accessibilityLabel={row.label}
      className="flex-row items-center gap-3 py-3"
    >
      <Search size={18} color={iconColor} />
      <Text
        numberOfLines={1}
        className="min-w-0 flex-1 font-geist text-base text-ink dark:text-dk-text"
      >
        {row.label}
      </Text>
      <Text
        numberOfLines={1}
        className="max-w-[42%] text-right font-geist text-xs text-gray-400 dark:text-dk-faint"
      >
        {reason}
      </Text>
    </Pressable>
  );
});
