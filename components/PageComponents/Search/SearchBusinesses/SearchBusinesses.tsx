import { useTranslation } from "react-i18next";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { SearchResultsLayout } from "@/components/PageComponents/Search/SearchResultsLayout";
import { useBusinessSearch } from "@/hooks/useBusinessSearch";
import type { BusinessItemDAO } from "@/http/business-api/types";

export function SearchBusinesses() {
  const { t } = useTranslation();
  const {
    businesses,
    isLoading,
    isPending,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    setFollowed,
  } = useBusinessSearch();
  return (
    <SearchResultsLayout<BusinessItemDAO>
      resultsKind="places"
      data={businesses}
      keyExtractor={(item) => item.id}
      renderItem={(item) => (
        <BusinessCardDetailed
          business={item}
          viewOrigin="search"
          onFollowChange={setFollowed}
        />
      )}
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
      emptyTitle={t("search.empty.businesses")}
    />
  );
}
