import { ProfileListTabPanel } from "./ProfileListTabPanel";
import { ProfilePicksTab } from "./ProfilePicksTab";
import { ProfileAboutTab } from "./ProfileAboutTab";
import { ProfileOffersTab } from "./ProfileOffersTab";
import { ProfileCollectionsTab } from "./ProfileCollectionsTab";
import { ProfileReviewsTab } from "./ProfileReviewsTab";
import type { BusinessItemDAO } from "@/http/business-api/types";
import type { BusinessAuthorship, ProfileTabCategory } from "@/hooks/useProfileList";

export type ProfileListTabType =
  | "my-lists"
  | "saved"
  | "offers"
  | "collaborative"
  | "contributed"
  | "shared-with-me"
  | "picks"
  | "collections"
  | "reviews"
  | "about";

interface ProfileTabPanelProps {
  tab: ProfileListTabType;
  userId: string;
  isOwnProfile?: boolean;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  selectedSort: string;
  onSortChange: (value: string) => void;
  pickFavoriteFilter: string;
  onPickFavoriteFilterChange: (value: string) => void;
  statusOptions: string[];
  sortOptions: string[];
  favoriteOptions: string[];
  isBusinessProfile?: boolean;
  isBusinessPage?: boolean;
  businessId?: string;
  businessName?: string;
  business?: BusinessItemDAO | null;
  businessAuthorship?: BusinessAuthorship;
  onBusinessAuthorshipChange?: (value: BusinessAuthorship) => void;
}

export function ProfileTabPanel({
  tab,
  userId,
  isOwnProfile = true,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  selectedSort,
  onSortChange,
  pickFavoriteFilter,
  onPickFavoriteFilterChange,
  statusOptions,
  sortOptions,
  favoriteOptions,
  isBusinessProfile = false,
  isBusinessPage = false,
  businessId,
  businessName,
  business,
  businessAuthorship = "about",
  onBusinessAuthorshipChange,
}: ProfileTabPanelProps) {
  if (tab === "picks") {
    return (
      <ProfilePicksTab
        userId={userId}
        isOwnProfile={isOwnProfile}
        favoriteFilter={pickFavoriteFilter}
        onFavoriteFilterChange={onPickFavoriteFilterChange}
        favoriteOptions={favoriteOptions}
        isBusinessProfile={isBusinessProfile}
        isBusinessPage={isBusinessPage}
        businessId={businessId}
        businessName={businessName}
        businessAuthorship={businessAuthorship}
        onBusinessAuthorshipChange={onBusinessAuthorshipChange}
      />
    );
  }

  if (tab === "collections") {
    return <ProfileCollectionsTab userId={userId} />;
  }

  if (tab === "reviews") {
    return <ProfileReviewsTab userId={userId} isOwnProfile={isOwnProfile} />;
  }

  if (tab === "about") {
    return <ProfileAboutTab business={business} />;
  }

  if (tab === "offers") {
    if (!businessId) {
      return null;
    }
    return <ProfileOffersTab businessId={businessId} />;
  }

  return (
    <ProfileListTabPanel
      tab={tab as ProfileTabCategory}
      userId={userId}
      isOwnProfile={isOwnProfile}
      selectedCategory={selectedCategory}
      onCategoryChange={onCategoryChange}
      selectedStatus={selectedStatus}
      onStatusChange={onStatusChange}
      selectedSort={selectedSort}
      onSortChange={onSortChange}
      pickFavoriteFilter={pickFavoriteFilter}
      onPickFavoriteFilterChange={onPickFavoriteFilterChange}
      statusOptions={statusOptions}
      sortOptions={sortOptions}
      favoriteOptions={favoriteOptions}
      isBusinessProfile={isBusinessProfile}
      isBusinessPage={isBusinessPage}
      businessId={businessId}
      businessName={businessName}
      businessAuthorship={businessAuthorship}
      onBusinessAuthorshipChange={onBusinessAuthorshipChange}
    />
  );
}
