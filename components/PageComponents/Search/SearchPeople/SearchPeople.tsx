import { useTranslation } from "react-i18next";
import { PeopleCard } from "@/components/PageComponents/People/PeopleCard";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { usePeopleSearch } from "@/hooks/usePeopleSearch";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";

export function SearchPeople() {
  const { t } = useTranslation();
  const {
    people,
    isLoading,
    isPending,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePeopleSearch();
  return (
    <SearchResultsLayout<UnifiedSearchPersonDAO>
      resultsKind="people"
      data={people}
      keyExtractor={(item) => item.id}
      renderItem={(item) => <PeopleCard data={item} />}
      isLoading={isLoading}
      isPending={isPending}
      error={error}
      onRetry={() => {
        void refetch();
      }}
      onLoadMore={() => {
        void fetchNextPage();
      }}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      emptyTitle={t("search.empty.people")}
    />
  );
}
