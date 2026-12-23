import { useMemo, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Users } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { OfferCard } from "@/components/ui/OfferCard";
import { toast } from "@/components/ui/Toast";
import { CollectionCard } from "@/components/PageComponents/Collections/CollectionCard";
import { OfferDetailsMain } from "@/components/PageComponents/Offers/OfferDetailsMain";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import { useDismissSharedWithMe } from "@/hooks/useDismissSharedWithMe";
import type {
  SharedEntityType,
  SharedRecipientDAO,
  SharedWithMeDAO,
} from "@/http/account-api/types";
import { mapNoteDaoToOfferItem } from "@/types/offer";
import { buildCollectionHref } from "@/utils/collectionMenu";
import { withViewOrigin } from "@/utils/viewTracking";
import { SharedByRow } from "./SharedByRow";

interface SharedWithMeSectionProps {
  shared: SharedWithMeDAO;
  totalCount: number;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}

interface SectionProps {
  title: string;
  count: number;
  children: ReactNode;
}

interface PendingRemoval {
  entityType: SharedEntityType;
  entityId: string;
}

function Section({ title, count, children }: SectionProps) {
  if (count === 0) return null;
  return (
    <View className="gap-3">
      <Text className="font-geist-semibold text-base text-ink dark:text-dk-text">
        {title} · {count}
      </Text>
      {children}
    </View>
  );
}

export function SharedWithMeSection({
  shared,
  totalCount,
  isPending,
  isError,
  onRetry,
}: SharedWithMeSectionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const dismiss = useDismissSharedWithMe();
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  // All lists start collapsed; expanding one collapses the others.
  const [expandedListId, setExpandedListId] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(
    null,
  );

  const { leftPicks, rightPicks } = useMemo(
    () => ({
      leftPicks: shared.picks.filter((_, index) => index % 2 === 0),
      rightPicks: shared.picks.filter((_, index) => index % 2 === 1),
    }),
    [shared.picks],
  );

  const { leftCollections, rightCollections } = useMemo(
    () => ({
      leftCollections: shared.collections.filter((_, index) => index % 2 === 0),
      rightCollections: shared.collections.filter((_, index) => index % 2 === 1),
    }),
    [shared.collections],
  );

  const renderSharedBy = (
    entityType: SharedEntityType,
    entityId: string,
    sharer: SharedRecipientDAO,
  ) => (
    <SharedByRow
      sharer={sharer}
      onRemove={() => setPendingRemoval({ entityType, entityId })}
    />
  );

  const handleConfirmRemove = () => {
    if (!pendingRemoval) return;
    dismiss.mutate(pendingRemoval, {
      onError: () => toast.error(t("saved.sharedWithMe.removeError")),
    });
    setPendingRemoval(null);
  };

  return (
    <SavedSectionState
      isPending={isPending}
      isError={isError}
      isEmpty={totalCount === 0}
      onRetry={onRetry}
      emptyIcon={<Users size={40} color="#D1D5DB" />}
      emptyTitle={t("saved.sharedWithMe.emptyTitle")}
      emptyDescription={t("saved.sharedWithMe.emptyDescription")}
    >
      <View className="gap-6">
        <Section
          title={t("saved.sharedWithMe.sectionLists")}
          count={shared.lists.length}
        >
          <View className="gap-4">
            {shared.lists.map(({ entity, shared_by }) => (
              <View key={entity.id}>
                <ListCardDetailed
                  list={entity}
                  collapsible
                  expanded={expandedListId === entity.id}
                  onExpand={() => setExpandedListId(entity.id)}
                  onCollapse={() => setExpandedListId(null)}
                />
                {renderSharedBy("list", entity.id, shared_by)}
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionCollections")}
          count={shared.collections.length}
        >
          <View className="flex-row gap-3">
            <View className="flex-1 gap-3">
              {leftCollections.map(({ entity, shared_by }) => (
                <View key={entity.id}>
                  <View className="flex-row">
                    <CollectionCard
                      collection={entity}
                      onPress={() => router.push(buildCollectionHref(entity.id))}
                    />
                  </View>
                  {renderSharedBy("collection", entity.id, shared_by)}
                </View>
              ))}
            </View>
            <View className="flex-1 gap-3">
              {rightCollections.map(({ entity, shared_by }) => (
                <View key={entity.id}>
                  <View className="flex-row">
                    <CollectionCard
                      collection={entity}
                      onPress={() => router.push(buildCollectionHref(entity.id))}
                    />
                  </View>
                  {renderSharedBy("collection", entity.id, shared_by)}
                </View>
              ))}
            </View>
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionPicks")}
          count={shared.picks.length}
        >
          <View className="flex-row gap-3">
            <View className="flex-1 gap-3">
              {leftPicks.map(({ entity, shared_by }) => (
                <View key={entity.id}>
                  <PickCard data={entity} />
                  {renderSharedBy("pick", entity.id, shared_by)}
                </View>
              ))}
            </View>
            <View className="flex-1 gap-3">
              {rightPicks.map(({ entity, shared_by }) => (
                <View key={entity.id}>
                  <PickCard data={entity} />
                  {renderSharedBy("pick", entity.id, shared_by)}
                </View>
              ))}
            </View>
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionOffers")}
          count={shared.offers.length}
        >
          <View className="gap-4">
            {shared.offers.map(({ entity, shared_by }) => (
              <View key={entity.id}>
                <OfferCard
                  offer={mapNoteDaoToOfferItem(entity)}
                  onPress={() => setSelectedOfferId(entity.id)}
                />
                {renderSharedBy("offer", entity.id, shared_by)}
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionBusinesses")}
          count={shared.businesses.length}
        >
          <View className="gap-4">
            {shared.businesses.map(({ entity, shared_by }) => (
              <View key={entity.id}>
                <BusinessCardDetailed business={entity} viewOrigin="other" />
                {renderSharedBy("business", entity.id, shared_by)}
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionPeople")}
          count={shared.profiles.length}
        >
          <View className="gap-4">
            {shared.profiles.map(({ entity, shared_by }) => {
              const username = entity.username?.trim() || t("common.user");
              return (
                <View key={entity.id}>
                  <Pressable
                    onPress={() =>
                      router.push(
                        withViewOrigin(
                          `/profile/${entity.id}`,
                          "other",
                        ) as never,
                      )
                    }
                    className="cursor-pointer flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-card p-3 dark:border-dk-border dark:bg-dk-card"
                  >
                    <Avatar
                      name={username}
                      src={entity.profile_image ?? undefined}
                      size="md"
                    />
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-geist-semibold text-base text-ink dark:text-dk-text"
                      >
                        {username}
                      </Text>
                    </View>
                  </Pressable>
                  {renderSharedBy("profile", entity.id, shared_by)}
                </View>
              );
            })}
          </View>
        </Section>
      </View>

      <OfferDetailsMain
        noteId={selectedOfferId ?? undefined}
        visible={selectedOfferId != null}
        onClose={() => setSelectedOfferId(null)}
        viewOrigin="other"
      />

      <ConfirmDeleteModal
        visible={pendingRemoval != null}
        onClose={() => setPendingRemoval(null)}
        onConfirm={handleConfirmRemove}
        title={t("saved.sharedWithMe.removeTitle")}
        message={
          pendingRemoval
            ? t(`saved.sharedWithMe.removeMessage.${pendingRemoval.entityType}`)
            : ""
        }
        confirmLabel={t("saved.sharedWithMe.removeConfirm")}
      />
    </SavedSectionState>
  );
}
