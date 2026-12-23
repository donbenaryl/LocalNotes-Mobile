import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Modal } from "@/components/ui/Modal";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { CategoryChip } from "@/components/ui/CategoryChip";
import { SwitchToggle, Toggle } from "@/components/ui/Toggle";
import { useCategories } from "@/hooks/useProfileList";
import {
  type SearchSort,
  useSearchStore,
} from "@/stores/useSearchStore";
import { DISTANCE_MILE_PRESETS } from "@/utils/searchAdvancedFilters";
import { VibeFilter } from "@/components/ui/VibeFilter";
import {
  MatchThresholdBody,
  useMatchDraft,
  type MatchPriorities,
} from "@/components/ui/MatchThreshhold";
import type { MatchHistogramFilters, MatchHistogramSurface } from "@/hooks/useMatchHistogram";
import { recordVibeUsage } from "@/utils/searchRecents";
import { FilterHeader } from "@/components/ui/FilterHeader";
import { SectionLabel } from "@/components/ui/SectionLabel";

const SHEET_HEIGHT_RATIO = 0.85;
/** The Modal footer is absolutely positioned over the sheet; pad the scroll content so the last row clears it. */
const FOOTER_CLEARANCE = 88;

interface AdvancedSearchSheetProps {
  isVisible: boolean;
  onClose: () => void;
  matchingCount?: number;
  /** Which surface the Match histogram describes (follows the active search tab). */
  histogramSurface?: MatchHistogramSurface;
  histogramFilters?: Omit<MatchHistogramFilters, "personalitySides">;
  /** Vibes apply to picks and lists only; hidden on the People tab. */
  showVibeFilter?: boolean;
  /** Distance does not apply to the People tab. */
  showDistanceFilter?: boolean;
  /** Offers distance alone and leaves every other stored filter untouched. */
  distanceOnly?: boolean;
}

export function AdvancedSearchSheet({
  isVisible,
  onClose,
  matchingCount,
  histogramSurface = "lists",
  histogramFilters,
  showVibeFilter = true,
  showDistanceFilter = true,
  distanceOnly = false,
}: AdvancedSearchSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { categories } = useCategories();

  const distanceMiles = useSearchStore((s) => s.distanceMiles);
  const selectedCategories = useSearchStore((s) => s.selectedCategories);
  const followingOnly = useSearchStore((s) => s.followingOnly);
  const sort = useSearchStore((s) => s.sort);
  const selectedVibes = useSearchStore((s) => s.selectedVibes);
  const matchThreshold = useSearchStore((s) => s.matchThreshold);
  const matchPriorities = useSearchStore((s) => s.matchPriorities);

  const [draftVibes, setDraftVibes] = useState<string[]>(selectedVibes);
  const matchDraft = useMatchDraft({
    // Inactive skips the match histogram request.
    isActive: isVisible && !distanceOnly,
    initialThreshold: matchThreshold,
    initialPriorities: matchPriorities,
    histogramSurface,
    histogramFilters: { ...histogramFilters, vibes: draftVibes },
    matchingCount,
  });
  const [draftDistance, setDraftDistance] = useState<number | null>(distanceMiles);
  const [draftCategories, setDraftCategories] = useState<string[]>(selectedCategories);
  const [draftFollowingOnly, setDraftFollowingOnly] = useState(followingOnly);
  const [draftSort, setDraftSort] = useState<SearchSort>(sort);

  // Re-seed the drafts from the store each time the sheet opens or the store changes underneath it.
  const [seed, setSeed] = useState({
    isVisible,
    distanceMiles,
    selectedCategories,
    followingOnly,
    sort,
    selectedVibes,
  });
  if (
    seed.isVisible !== isVisible ||
    seed.distanceMiles !== distanceMiles ||
    seed.selectedCategories !== selectedCategories ||
    seed.followingOnly !== followingOnly ||
    seed.sort !== sort ||
    seed.selectedVibes !== selectedVibes
  ) {
    setSeed({
      isVisible,
      distanceMiles,
      selectedCategories,
      followingOnly,
      sort,
      selectedVibes,
    });
    if (isVisible) {
      setDraftDistance(distanceMiles);
      setDraftCategories(selectedCategories);
      setDraftFollowingOnly(followingOnly);
      setDraftSort(sort);
      setDraftVibes(selectedVibes);
    }
  }

  const { reset: resetMatchDraft } = matchDraft;
  const handleReset = useCallback(() => {
    if (distanceOnly) {
      setDraftDistance(null);
      return;
    }
    setDraftVibes([]);
    resetMatchDraft();
    setDraftDistance(null);
    setDraftCategories([]);
    setDraftFollowingOnly(false);
    setDraftSort("best");
  }, [distanceOnly, resetMatchDraft]);

  const handleApply = useCallback(() => {
    if (distanceOnly) {
      useSearchStore.setState({ distanceMiles: draftDistance });
      onClose();
      return;
    }
    // Single store write avoids cascading header/query re-renders mid-modal dismiss.
    const nextPriorities: MatchPriorities = matchDraft.localPriorities;
    if (showVibeFilter) void recordVibeUsage(draftVibes);
    useSearchStore.setState({
      ...(showVibeFilter ? { selectedVibes: draftVibes } : {}),
      matchThreshold: matchDraft.localThreshold,
      matchPriorities: nextPriorities,
      distanceMiles: draftDistance,
      selectedCategories: draftCategories,
      followingOnly: draftFollowingOnly,
      sort: draftSort,
    });
    onClose();
  }, [
    draftVibes,
    showVibeFilter,
    matchDraft.localThreshold,
    matchDraft.localPriorities,
    draftDistance,
    draftCategories,
    draftFollowingOnly,
    draftSort,
    distanceOnly,
    onClose,
  ]);

  const handleToggleCategory = useCallback((categoryId: string) => {
    setDraftCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId],
    );
  }, []);

  return (
    <Modal
      visible={isVisible}
      onClose={onClose}
      sheetHeightRatio={SHEET_HEIGHT_RATIO}
      footer={
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-sm text-ink dark:text-dk-text">
            {matchingCount !== undefined ? (
              <>
                <Text className="font-geist-bold">{matchingCount}</Text>
                {" · "}
              </>
            ) : null}
            {t("search.filters.title")}
          </Text>
          <View className="flex-row items-center gap-3">
            <LocalNotesButton
              label={t("search.filters.showResults")}
              onPress={handleApply}
              variant="dark"
              size="sm"
              isWidthFull={false}
            />
          </View>
        </View>
      }
    >
      <FilterHeader
        title={t("search.filters.title")}
        accentTitle=""
        actionLabel="Clear"
        onAction={handleReset}
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: insets.bottom + FOOTER_CLEARANCE,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {showVibeFilter && !distanceOnly ? (
          <View className="mb-6">
            <SectionLabel label={t("search.filters.vibe")} className="mb-3" />
            <VibeFilter
              selectedVibes={draftVibes}
              onVibesChange={setDraftVibes}
              onClear={() => setDraftVibes([])}
              showHeader={false}
              contentBottomPad={0}
            />
          </View>
        ) : null}

        {distanceOnly ? null : (
          <View className="mb-6">
            <MatchThresholdBody draft={matchDraft} showHeader={false} />
          </View>
        )}

        {showDistanceFilter ? (
          <>
            <SectionLabel label={t("search.filters.distance")} className="mb-3" />
            <View className="mb-6 flex-row flex-wrap gap-2">
              {DISTANCE_MILE_PRESETS.map((miles) => {
                const label =
                  miles == null
                    ? t("search.filters.distanceAny")
                    : t("search.filters.distanceMiles", { miles });
                return (
                  <LocalNotesButton
                    key={String(miles)}
                    label={label}
                    onPress={() => setDraftDistance(miles)}
                    variant={draftDistance === miles ? "dark" : "light"}
                    size="xs"
                    isWidthFull={false}
                  />
                );
              })}
            </View>
          </>
        ) : null}

        {distanceOnly ? null : (
          <>
            <SectionLabel label={t("search.filters.categories")} className="mb-3" />
            <View className="mb-6 flex-row flex-wrap gap-2">
              {categories.map((category) => (
                <CategoryChip
                  key={category.id}
                  label={category.name}
                  isSelected={draftCategories.includes(category.id)}
                  onPress={() => handleToggleCategory(category.id)}
                />
              ))}
            </View>

            <SectionLabel label={t("search.filters.trusted")} className="mb-3" />
            <View className="mb-6 flex-row items-center justify-between gap-3 rounded-xl border border-gray-200 bg-card px-3 py-3 dark:border-dk-border dark:bg-dk-card">
              <View className="flex-1 pr-2">
                <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text">
                  {t("search.filters.trustedTitle")}
                </Text>
                <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                  {t("search.filters.trustedHelp")}
                </Text>
              </View>
              <SwitchToggle
                value={draftFollowingOnly}
                onChange={setDraftFollowingOnly}
              />
            </View>

            <SectionLabel label={t("search.filters.sort")} className="mb-3" />
            <Toggle
              value={draftSort}
              onChange={setDraftSort}
              fullWidth
              options={[
                { value: "best", label: t("search.filters.sortBest") },
                { value: "nearest", label: t("search.filters.sortNearest") },
                { value: "newest", label: t("search.filters.sortNewest") },
              ]}
            />
          </>
        )}
      </ScrollView>
    </Modal>
  );
}
