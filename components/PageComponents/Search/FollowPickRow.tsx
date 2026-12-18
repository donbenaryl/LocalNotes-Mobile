import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PickPreviewImage } from "@/components/ui/PickPreviewImage";
import type { SearchFollowPick } from "@/constants/searchSuggestions";

interface FollowPickRowProps {
  pick: SearchFollowPick;
  index: number;
  isLast: boolean;
  onSelect: (pick: SearchFollowPick) => void;
}

export const FollowPickRow = memo(function FollowPickRow({
  pick,
  index,
  isLast,
  onSelect,
}: FollowPickRowProps) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => onSelect(pick)}
      accessibilityRole="button"
      accessibilityLabel={pick.title}
      className="flex-row items-start gap-3 py-3"
    >
      <PickPreviewImage imageUrl={pick.imageUrl} index={index} size="md" />
      <View
        className={`min-w-0 flex-1 gap-0.5 pb-3 ${
          isLast ? "" : "border-b border-gray-100 dark:border-dk-line"
        }`}
      >
        <Text
          numberOfLines={1}
          className="font-geist-semibold text-base text-ink dark:text-dk-text"
        >
          {pick.title}
        </Text>
        <Text
          numberOfLines={1}
          className="font-geist text-sm text-gray-500 dark:text-dk-muted"
        >
          {[pick.category, pick.place].filter(Boolean).join(" · ")}
        </Text>
        <Text
          numberOfLines={1}
          className="font-geist text-sm text-gray-500 dark:text-dk-muted"
        >
          {pick.matchPercent !== undefined ? (
            <Text className="font-geist-medium text-brand dark:text-dk-text">
              {t("search.matchPercent", { percent: pick.matchPercent })}
            </Text>
          ) : null}
          {t("search.matchByAuthor", { username: pick.username })}
        </Text>
      </View>
    </Pressable>
  );
});
