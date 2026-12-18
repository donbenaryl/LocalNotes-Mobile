import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type ViewInstance,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { useKeyboardState } from "react-native-keyboard-controller";
import { FollowPickRow } from "@/components/PageComponents/Search/FollowPickRow";
import { RecentQueryRow } from "@/components/PageComponents/Search/RecentQueryRow";
import { SuggestionRow } from "@/components/PageComponents/Search/SuggestionRow";
import type {
  SearchFollowPick,
  SearchSuggestion,
} from "@/constants/searchSuggestions";
import { computeDropdownMaxHeight } from "@/utils/searchDropdownLayout";

type SearchFocusDropdownProps = {
  visible: boolean;
  recentQueries: string[];
  suggestions: SearchSuggestion[];
  followingPicks: SearchFollowPick[];
  onSelect: (query: string) => void;
  onRemoveRecent: (query: string) => void;
  onClearRecent: () => void;
  onSelectFollowPick: (pick: SearchFollowPick) => void;
  onDismiss: () => void;
};

export const SearchFocusDropdown = memo(function SearchFocusDropdown({
  visible,
  recentQueries,
  suggestions,
  followingPicks,
  onSelect,
  onRemoveRecent,
  onClearRecent,
  onSelectFollowPick,
  onDismiss,
}: SearchFocusDropdownProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardState((s) => s.height);
  const hostRef = useRef<ViewInstance>(null);
  const [dropdownTopY, setDropdownTopY] = useState(0);
  const iconColor = colorScheme === "dark" ? "#A79E92" : "#6C727F";
  const mutedIcon = colorScheme === "dark" ? "#8F877C" : "#9EA4AF";

  // Measured only when the dropdown opens or the window resizes, not on every layout pass.
  const measureTop = useCallback(() => {
    requestAnimationFrame(() => {
      hostRef.current?.measureInWindow((_x, y) => {
        setDropdownTopY((prev) => (prev === y ? prev : y));
      });
    });
  }, []);

  useEffect(() => {
    if (visible) measureTop();
  }, [visible, measureTop, windowHeight]);

  const maxHeight = useMemo(
    () =>
      computeDropdownMaxHeight({
        windowHeight,
        topY: dropdownTopY,
        keyboardHeight,
      }),
    [windowHeight, dropdownTopY, keyboardHeight],
  );

  if (!visible) return null;

  const hasRecent = recentQueries.length > 0;
  const hasSuggestions = suggestions.length > 0;
  const hasFollowing = followingPicks.length > 0;

  if (!hasRecent && !hasSuggestions && !hasFollowing) {
    return null;
  }

  return (
    <View
      ref={hostRef}
      pointerEvents="box-none"
      className="absolute left-0 right-0 top-full z-50"
    >
      <View
        className="border-b border-gray-100 bg-page dark:border-dk-line dark:bg-dk-page"
        style={{ maxHeight }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          bounces={false}
          style={{ maxHeight }}
        >
          <View className="px-4 pb-4 pt-2">
            {hasRecent ? (
              <View className="mb-5">
                <View className="mb-1 flex-row items-center justify-between">
                  <Text className="font-geist-semibold text-sm text-gray-500 dark:text-dk-muted">
                    {t("search.recent")}
                  </Text>
                  <Pressable
                    onPress={onClearRecent}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t("search.clear")}
                    className="cursor-pointer py-1"
                  >
                    <Text className="font-geist-medium text-sm text-brand dark:text-dk-text">
                      {t("search.clear")}
                    </Text>
                  </Pressable>
                </View>
                {recentQueries.map((query) => (
                  <RecentQueryRow
                    key={query}
                    query={query}
                    iconColor={iconColor}
                    mutedIcon={mutedIcon}
                    onSelect={onSelect}
                    onRemove={onRemoveRecent}
                  />
                ))}
              </View>
            ) : null}

            {hasSuggestions ? (
              <View className={hasFollowing ? "mb-5" : undefined}>
                <Text className="mb-1 font-geist-semibold text-sm text-gray-500 dark:text-dk-muted">
                  {t("search.suggestedForYou")}
                </Text>
                {suggestions.map((row) => (
                  <SuggestionRow
                    key={`${row.source}:${row.label}`}
                    row={row}
                    iconColor={iconColor}
                    onSelect={onSelect}
                  />
                ))}
              </View>
            ) : null}

            {hasFollowing ? (
              <View>
                <Text className="mb-2 font-geist-semibold text-base text-ink dark:text-dk-text">
                  {t("search.newFromPeopleYouFollow")}
                </Text>
                {followingPicks.map((pick, index) => (
                  <FollowPickRow
                    key={pick.id}
                    pick={pick}
                    index={index}
                    isLast={index === followingPicks.length - 1}
                    onSelect={onSelectFollowPick}
                  />
                ))}
              </View>
            ) : null}
          </View>
        </ScrollView>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("search.cancel")}
        onPress={onDismiss}
        className="bg-transparent"
        style={{ height: windowHeight }}
      />
    </View>
  );
});
