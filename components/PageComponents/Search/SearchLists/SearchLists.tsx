import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { useListSearch } from "@/hooks/useListSearch";
import { useTranslation } from "react-i18next";
import type { ListItemDAO } from "@/http/list-api/types";

export function SearchLists() {
  const { t } = useTranslation();
  const {
    lists,
    isLoading,
    isPending,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useListSearch();
  return (
    <SearchResultsLayout<ListItemDAO>
      resultsKind="lists"
      data={lists}
      keyExtractor={(item) => item.id}
      renderItem={(item) => <ListCardDetailed list={item} />}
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
      emptyTitle={t("search.empty.lists")}
    />
  );
}
