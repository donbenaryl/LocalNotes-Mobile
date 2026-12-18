import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/Skeleton";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { CollectionsGridSkeleton } from "@/components/PageComponents/Collections/CollectionsGridSkeleton";
import { ProfileListTabSkeleton } from "@/components/PageComponents/Profile/ProfileListTabSkeleton";
import { ProfilePicksTabSkeleton } from "@/components/PageComponents/Profile/ProfilePicksTabSkeleton";
import {
  getSearchSkeletonSections,
  type SearchResultsKind,
  type SearchSkeletonSection,
} from "@/utils/searchSkeleton";

function PeopleCardSkeleton() {
  return (
    <WhiteBox className="p-3">
      <View className="flex-row items-start gap-3">
        <Skeleton className="h-12 w-12 rounded-full" />
        <View className="min-w-0 flex-1 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 gap-1.5">
              <Skeleton className="h-3.5 w-2/5 rounded-lg" />
              <Skeleton className="h-3 w-1/4 rounded-lg" />
            </View>
            <Skeleton className="h-4 w-9 rounded-md" />
          </View>
          <Skeleton className="h-3 w-full rounded-lg" />
          <Skeleton className="h-3 w-3/4 rounded-lg" />
          <View className="mt-1 flex-row items-center justify-between gap-2">
            <Skeleton className="h-3 w-1/2 rounded-lg" />
            <Skeleton className="h-7 w-16 rounded-full" />
          </View>
        </View>
      </View>
    </WhiteBox>
  );
}

function PeopleSkeleton({ count }: { count: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: count }).map((_, index) => (
        <PeopleCardSkeleton key={index} />
      ))}
    </View>
  );
}

function SectionHeaderSkeleton() {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Skeleton className="h-4 w-20 rounded-lg" />
      <Skeleton className="h-3 w-16 rounded-lg" />
    </View>
  );
}

function renderSection(section: SearchSkeletonSection, isAll: boolean) {
  switch (section) {
    case "picks":
      return <ProfilePicksTabSkeleton />;
    case "lists":
      return <ProfileListTabSkeleton />;
    case "collections":
      return <CollectionsGridSkeleton />;
    case "people":
      return <PeopleSkeleton count={isAll ? 2 : 4} />;
  }
}

interface SearchResultsSkeletonProps {
  kind: SearchResultsKind;
}

/** Placeholder shown while a search tab has nothing to display yet; mirrors that tab's layout. */
export function SearchResultsSkeleton({ kind }: SearchResultsSkeletonProps) {
  const { t } = useTranslation();
  const sections = getSearchSkeletonSections(kind);
  const isAll = kind === "all";

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={t("search.loading")}
      className="gap-6 overflow-hidden px-4"
      style={{ flex: 1, minHeight: 0 }}
    >
      {sections.map((section) => (
        <View key={section}>
          {isAll ? <SectionHeaderSkeleton /> : null}
          {renderSection(section, isAll)}
        </View>
      ))}
    </View>
  );
}
