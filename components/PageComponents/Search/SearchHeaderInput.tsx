import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { SearchFocusDropdown } from "@/components/PageComponents/Search/SearchFocusDropdown";
import { useSearchChromeStore } from "@/stores/useSearchChromeStore";
import { useSearchStore } from "@/stores/useSearchStore";
import { useSearchFocusSuggestions } from "@/hooks/useSearchFocusSuggestions";
import type { SearchFollowPick } from "@/constants/searchSuggestions";
import type { ListItemPublic } from "@/http/list-api/types";

const BLUR_DISMISS_DELAY_MS = 180;

interface SearchHeaderInputProps {
  onBack: () => void;
  onOpenFollowPick: (item: ListItemPublic) => void;
}

/**
 * Owns the live `query` so keystrokes re-render only this header, not the whole Search screen.
 * Handlers read the latest text via `getState()` to keep their identities stable.
 */
export const SearchHeaderInput = memo(function SearchHeaderInput({
  onBack,
  onOpenFollowPick,
}: SearchHeaderInputProps) {
  const { t } = useTranslation();
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const commitQuery = useSearchStore((s) => s.commitQuery);
  const setIsClearingSearch = useSearchChromeStore(
    (s) => s.setIsClearingSearch,
  );

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const isFocusedRef = useRef(false);
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    recentQueries,
    suggestions,
    followingPicks,
    followingPickItems,
    rememberQuery,
    removeQuery,
    clearQueries,
    refreshLocal,
  } = useSearchFocusSuggestions({ enabled: isSearchFocused, query });

  const updateFocused = useCallback((next: boolean) => {
    isFocusedRef.current = next;
    setIsSearchFocused(next);
  }, []);

  const cancelBlurTimeout = useCallback(() => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  }, []);

  const dismissFocusDropdown = useCallback(() => {
    cancelBlurTimeout();
    updateFocused(false);
  }, [cancelBlurTimeout, updateFocused]);

  const handleSearchFocus = useCallback(() => {
    cancelBlurTimeout();
    updateFocused(true);
    void refreshLocal();
  }, [cancelBlurTimeout, refreshLocal, updateFocused]);

  const handleSearchBlur = useCallback(() => {
    blurTimeoutRef.current = setTimeout(() => {
      updateFocused(false);
      blurTimeoutRef.current = null;
    }, BLUR_DISMISS_DELAY_MS);
  }, [updateFocused]);

  const handleQueryChange = useCallback(
    (text: string) => {
      cancelBlurTimeout();
      setQuery(text);
      if (!isFocusedRef.current) updateFocused(true);
    },
    [cancelBlurTimeout, setQuery, updateFocused],
  );

  const handleCommitQuery = useCallback(
    (next?: string) => {
      Keyboard.dismiss();
      const value =
        typeof next === "string" ? next : useSearchStore.getState().query;
      // Clearing sets this flag itself; any other commit must not leave it on.
      if (value.trim()) setIsClearingSearch(false);
      commitQuery(value);
      if (value.trim()) {
        void rememberQuery(value);
      }
      dismissFocusDropdown();
    },
    [commitQuery, dismissFocusDropdown, rememberQuery, setIsClearingSearch],
  );

  const handleSearchPress = useCallback(() => {
    handleCommitQuery();
  }, [handleCommitQuery]);

  const handleClearQuery = useCallback(() => {
    Keyboard.dismiss();
    dismissFocusDropdown();
    // Show loading now; the empty-query commit and refetch land a few frames later.
    // Skip if nothing was committed: clearing then triggers no new search.
    if (useSearchStore.getState().committedQuery !== "") {
      setIsClearingSearch(true);
    }
  }, [dismissFocusDropdown, setIsClearingSearch]);

  const handleSelectSuggestion = useCallback(
    (label: string) => {
      Keyboard.dismiss();
      setQuery(label);
      commitQuery(label);
      void rememberQuery(label);
      dismissFocusDropdown();
    },
    [commitQuery, dismissFocusDropdown, rememberQuery, setQuery],
  );

  const handleSelectFollowPick = useCallback(
    (pick: SearchFollowPick) => {
      Keyboard.dismiss();
      dismissFocusDropdown();
      const full = followingPickItems.find((item) => item.id === pick.id);
      if (full) onOpenFollowPick(full);
    },
    [dismissFocusDropdown, followingPickItems, onOpenFollowPick],
  );

  const handleRemoveRecent = useCallback(
    (q: string) => {
      void removeQuery(q);
    },
    [removeQuery],
  );

  const handleClearRecent = useCallback(() => {
    void clearQueries();
  }, [clearQueries]);

  useEffect(() => cancelBlurTimeout, [cancelBlurTimeout]);

  return (
    <View className="relative z-30">
      <PageHeader
        borderless
        includeSafeArea={false}
        onBack={onBack}
        rightChild={
          <Pressable
            onPress={handleSearchPress}
            accessibilityRole="button"
            accessibilityLabel={t("common.search")}
            className="cursor-pointer py-2"
          >
            <Text className="font-geist-semibold text-sm text-brand dark:text-dk-text">
              {t("common.search")}
            </Text>
          </Pressable>
        }
      >
        <SearchBar
          value={query}
          onChangeText={handleQueryChange}
          onCommit={handleCommitQuery}
          onClear={handleClearQuery}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
        />
      </PageHeader>

      <SearchFocusDropdown
        visible={isSearchFocused}
        recentQueries={recentQueries}
        suggestions={suggestions}
        followingPicks={followingPicks}
        onSelect={handleSelectSuggestion}
        onRemoveRecent={handleRemoveRecent}
        onClearRecent={handleClearRecent}
        onSelectFollowPick={handleSelectFollowPick}
        onDismiss={dismissFocusDropdown}
      />
    </View>
  );
});
