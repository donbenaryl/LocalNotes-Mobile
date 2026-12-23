import { useMemo, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Send } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { BusinessCardDetailed } from "@/components/ui/BusinessCardDetailed";
import { ListCardDetailed } from "@/components/ui/ListCardDetailed";
import { OfferCard } from "@/components/ui/OfferCard";
import { CollectionCard } from "@/components/PageComponents/Collections/CollectionCard";
import { OfferDetailsMain } from "@/components/PageComponents/Offers/OfferDetailsMain";
import { PickCard } from "@/components/PageComponents/Profile/PickCard";
import { SavedSectionState } from "@/components/PageComponents/Saved/SavedSectionState";
import type {
  SharedByMeDAO,
  SharedRecipientDAO,
} from "@/http/account-api/types";
import { mapNoteDaoToOfferItem } from "@/types/offer";
import { buildCollectionHref } from "@/utils/collectionMenu";
import { withViewOrigin } from "@/utils/viewTracking";
import { SharedRecipientsSheet } from "./SharedRecipientsSheet";
import { SharedWithRow } from "./SharedWithRow";

interface SharedWithOthersSectionProps {
  shared: SharedByMeDAO;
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

export function SharedWithOthersSection({
  shared,
  totalCount,
  isPending,
  isError,
  onRetry,
}: SharedWithOthersSectionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  // All lists start collapsed; expanding one collapses the others.
  const [sheetRecipients, setSheetRecipients] = useState<
    SharedRecipientDAO[] | null
  >(null);
  const [expandedListId, setExpandedListId] = useState<string | null>(null);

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

  return (
    <SavedSectionState
      isPending={isPending}
      isError={isError}
      isEmpty={totalCount === 0}
      onRetry={onRetry}
      emptyIcon={<Send size={40} color="#D1D5DB" />}
      emptyTitle={t("saved.sharedWithMe.emptyOthersTitle")}
      emptyDescription={t("saved.sharedWithMe.emptyOthersDescription")}
    >
      <View className="gap-6">
        <Section
          title={t("saved.sharedWithMe.sectionCollections")}
          count={shared.collections.length}
        >
          <View className="flex-row gap-3">
            <View className="flex-1 gap-3">
              {leftCollections.map(({ entity, shared_with }) => (
                <View key={entity.id}>
                  <View className="flex-row">
                    <CollectionCard
                      collection={entity}
                      onPress={() => router.push(buildCollectionHref(entity.id))}
                    />
                  </View>
                  <SharedWithRow
                    recipients={shared_with}
                    onPress={() => setSheetRecipients(shared_with)}
                  />
                </View>
              ))}
            </View>
            <View className="flex-1 gap-3">
              {rightCollections.map(({ entity, shared_with }) => (
                <View key={entity.id}>
                  <View className="flex-row">
                    <CollectionCard
                      collection={entity}
                      onPress={() => router.push(buildCollectionHref(entity.id))}
                    />
                  </View>
                  <SharedWithRow
                    recipients={shared_with}
                    onPress={() => setSheetRecipients(shared_with)}
                  />
                </View>
              ))}
            </View>
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionLists")}
          count={shared.lists.length}
        >
          <View className="gap-4">
            {shared.lists.map(({ entity, shared_with }) => (
              <View key={entity.id}>
                <ListCardDetailed
                  list={entity}
                  collapsible
                  expanded={expandedListId === entity.id}
                  onExpand={() => setExpandedListId(entity.id)}
                  onCollapse={() => setExpandedListId(null)}
                />
                <SharedWithRow
                  recipients={shared_with}
                  onPress={() => setSheetRecipients(shared_with)}
                />
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionPicks")}
          count={shared.picks.length}
        >
          <View className="flex-row gap-3">
            <View className="flex-1 gap-3">
              {leftPicks.map(({ entity, shared_with }) => (
                <View key={entity.id}>
                  <PickCard data={entity} />
                  <SharedWithRow
                    recipients={shared_with}
                    onPress={() => setSheetRecipients(shared_with)}
                  />
                </View>
              ))}
            </View>
            <View className="flex-1 gap-3">
              {rightPicks.map(({ entity, shared_with }) => (
                <View key={entity.id}>
                  <PickCard data={entity} />
                  <SharedWithRow
                    recipients={shared_with}
                    onPress={() => setSheetRecipients(shared_with)}
                  />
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
            {shared.offers.map(({ entity, shared_with }) => (
              <View key={entity.id}>
                <OfferCard
                  offer={mapNoteDaoToOfferItem(entity)}
                  onPress={() => setSelectedOfferId(entity.id)}
                />
                <SharedWithRow
                  recipients={shared_with}
                  onPress={() => setSheetRecipients(shared_with)}
                />
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionBusinesses")}
          count={shared.businesses.length}
        >
          <View className="gap-4">
            {shared.businesses.map(({ entity, shared_with }) => (
              <View key={entity.id}>
                <BusinessCardDetailed business={entity} viewOrigin="other" />
                <SharedWithRow
                  recipients={shared_with}
                  onPress={() => setSheetRecipients(shared_with)}
                />
              </View>
            ))}
          </View>
        </Section>

        <Section
          title={t("saved.sharedWithMe.sectionPeople")}
          count={shared.profiles.length}
        >
          <View className="gap-4">
            {shared.profiles.map(({ entity, shared_with }) => {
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
                  <SharedWithRow
                    recipients={shared_with}
                    onPress={() => setSheetRecipients(shared_with)}
                  />
                </View>
              );
            })}
          </View>
        </Section>
      </View>

      <SharedRecipientsSheet
        visible={sheetRecipients != null}
        recipients={sheetRecipients ?? []}
        onClose={() => setSheetRecipients(null)}
      />

      <OfferDetailsMain
        noteId={selectedOfferId ?? undefined}
        visible={selectedOfferId != null}
        onClose={() => setSelectedOfferId(null)}
        viewOrigin="other"
      />
    </SavedSectionState>
  );
}
