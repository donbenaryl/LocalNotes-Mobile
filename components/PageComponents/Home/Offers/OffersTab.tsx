import { useCallback, useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { useRegisterSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { Clock, MapPin, Star, Tag } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import { EmptyScreen } from "@/components/ui/EmptyScreen";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { LocationPickerChip } from "@/components/ui/LocationInputModal";
import { OfferCard } from "@/components/ui/OfferCard";
import { OfferDetailsMain } from "@/components/PageComponents/Offers/OfferDetailsMain";
import { useOffersFeed } from "@/hooks/useOffersFeed";
import { useSelectableLocation } from "@/hooks/useSelectableLocation";
import type { Location as GeoLocation } from "@/http/list-api/types";
import type { OfferCardItem } from "@/types/offer";
import { OffersTabSkeleton } from "./OffersTabSkeleton";

interface OffersSectionProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  offers: OfferCardItem[];
  badge?: ReactNode;
  onOfferPress: (offerId: string) => void;
}

function OffersLocationBar({
  cityLabel,
  isLoading,
  isAllSelected,
  onLocationSelected,
  onAllSelected,
  onCurrentLocationEnabled,
}: {
  cityLabel: string;
  isLoading: boolean;
  isAllSelected: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected: () => void;
  onCurrentLocationEnabled: () => void;
}) {
  return (
    <View className="mb-1 flex-row items-center justify-end px-4">
      <LocationPickerChip
        cityLabel={cityLabel}
        isLoading={isLoading}
        isAllSelected={isAllSelected}
        onLocationSelected={onLocationSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
      />
    </View>
  );
}

function OffersShell({
  cityLabel,
  isLocationLoading,
  isAllSelected,
  onLocationSelected,
  onAllSelected,
  onCurrentLocationEnabled,
  children,
}: {
  cityLabel: string;
  isLocationLoading: boolean;
  isAllSelected: boolean;
  onLocationSelected: (location: GeoLocation) => void;
  onAllSelected: () => void;
  onCurrentLocationEnabled: () => void;
  children: ReactNode;
}) {
  return (
    <View>
      <OffersLocationBar
        cityLabel={cityLabel}
        isLoading={isLocationLoading}
        isAllSelected={isAllSelected}
        onLocationSelected={onLocationSelected}
        onAllSelected={onAllSelected}
        onCurrentLocationEnabled={onCurrentLocationEnabled}
      />
      {children}
    </View>
  );
}

function OffersSection({
  icon,
  title,
  subtitle,
  offers,
  badge,
  onOfferPress,
}: OffersSectionProps) {
  if (offers.length === 0) return null;

  return (
    <View className="mb-6">
      <View className="mb-3 flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-row items-center gap-2">
          {icon}
          <View className="min-w-0 flex-1">
            <Text className="font-geist-bold text-base text-ink dark:text-dk-text">
              {title}
            </Text>
            <Text className="font-geist text-xs text-gray-400 dark:text-dk-faint">
              {subtitle}
            </Text>
          </View>
        </View>
        <View className="ml-2 shrink-0 rounded-md bg-gray-100 px-2 py-0.5 dark:bg-dk-card">
          <Text className="font-geist-medium text-sm text-gray-600 dark:text-dk-muted">
            {offers.length}
          </Text>
        </View>
      </View>

      <View className="gap-4">
        {offers.map((offer) => (
          <OfferCard
            key={offer.id}
            offer={offer}
            badge={badge}
            onPress={() => onOfferPress(offer.id)}
          />
        ))}
      </View>
    </View>
  );
}

export function OffersTab() {
  const { t } = useTranslation();
  const {
    cityLabel,
    isLoading: isLocationLoading,
    coordinates,
    isAllSelected,
    onLocationSelected,
    onAllSelected,
    onCurrentLocationEnabled,
  } = useSelectableLocation();
  const { sections, totalCount, isLoading, isRefetching, error, refetch } =
    useOffersFeed(coordinates, !isLocationLoading);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  useRegisterSectionPullToRefresh("offers", handleRefresh, isRefetching);

  const shellProps = {
    cityLabel,
    isLocationLoading,
    isAllSelected,
    onLocationSelected,
    onAllSelected,
    onCurrentLocationEnabled,
  };

  if (isLoading || isLocationLoading) {
    return (
      <OffersShell {...shellProps}>
        <OffersTabSkeleton />
      </OffersShell>
    );
  }

  if (error) {
    return (
      <OffersShell {...shellProps}>
        <View className="items-center justify-center px-6 py-20">
          <Text className="mb-4 text-center font-geist text-base text-gray-600 dark:text-dk-muted">
            {t("offers.error")}
          </Text>
          <LocalNotesButton
            label={t("offers.retry")}
            onPress={() => void refetch()}
            variant="dark"
          />
        </View>
      </OffersShell>
    );
  }

  const followedBadge = (
    <Badge
      label={t("offers.followedBadge")}
      variant="primary"
      leftIcon={<Star size={12} color="#1A1714" />}
    />
  );

  const nearYouBadge = (
    <Badge
      label={t("offers.nearYouBadge")}
      variant="secondary"
      leftIcon={<MapPin size={12} color="#3B82F6" />}
    />
  );

  return (
    <OffersShell {...shellProps}>
      <View className="px-4">
        <View className="mb-6">
          <Text className="font-geist-bold text-lg text-ink dark:text-dk-text">
            {t("offers.title")} ({totalCount})
          </Text>
          <Text className="mt-1 font-geist text-sm text-gray-500 dark:text-dk-muted">
            {t("offers.description")}
          </Text>
        </View>

        {totalCount === 0 ? (
          <EmptyScreen
            title={t("offers.empty")}
            description={t("offers.emptyDescription")}
            className="justify-center py-20"
          />
        ) : (
          <>
            <OffersSection
              icon={<Clock size={20} color="#1A1714" />}
              title={t("offers.sections.expiringSoon.title")}
              subtitle={t("offers.sections.expiringSoon.subtitle")}
              offers={sections.expiringSoon}
              onOfferPress={setSelectedOfferId}
            />
            <OffersSection
              icon={<Star size={20} color="#1A1714" />}
              title={t("offers.sections.followed.title")}
              subtitle={t("offers.sections.followed.subtitle")}
              offers={sections.followed}
              badge={followedBadge}
              onOfferPress={setSelectedOfferId}
            />
            <OffersSection
              icon={<MapPin size={20} color="#3B82F6" />}
              title={t("offers.sections.nearYou.title")}
              subtitle={t("offers.sections.nearYou.subtitle")}
              offers={sections.nearYou}
              badge={nearYouBadge}
              onOfferPress={setSelectedOfferId}
            />
            <OffersSection
              icon={<Tag size={20} color="#9CA3AF" />}
              title={t("offers.sections.moreOffers.title")}
              subtitle={t("offers.sections.moreOffers.subtitle")}
              offers={sections.other}
              onOfferPress={setSelectedOfferId}
            />
          </>
        )}
      </View>

      <OfferDetailsMain
        noteId={selectedOfferId ?? undefined}
        visible={selectedOfferId != null}
        onClose={() => setSelectedOfferId(null)}
      />
    </OffersShell>
  );
}
