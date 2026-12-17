import { toast } from "@/components/ui/Toast";
import { saveErrorMessage, unwrapResult } from "@/utils/saveToast";
import { useCallback, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { mapItemToListItemPublic } from "@/components/ui/ListCardDetailed";
import { useListDetailModalStore } from "@/stores/useListDetailModalStore";
import { overlays } from "@/stores/useOverlayStore";
import { ListPickSection } from "@/components/ui/ListPickSection";
import { PersonalityMatchPill } from "@/components/ui/PersonalityMatchPill";
import type { ActivityListData } from "@/http/home-api/type";
import listService from "@/http/list-api/list.service";
import type { Item, ListItemDAO } from "@/http/list-api/types";
import { useAuthStore } from "@/stores/useAuthStore";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { invalidateCollectionCaches } from "@/utils/collectionQueryKeys";
import { showSavedToast } from "@/utils/savedToast";
import { clampPercent, getListMatchPercent } from "@/utils/matchScore";
import {
  formatCityRegion,
  getItemImageUrl,
  isActivityListData,
  type ListActivity,
} from "@/utils/followingFeed";
import { formatRelativeTime } from "@/utils/time";
import { FollowingActivityHeader } from "./FollowingActivityHeader";
import { FollowingBookmarkButton } from "./FollowingBookmarkButton";
import { FollowingUnavailableCard } from "./FollowingUnavailableCard";

interface FollowingListCardProps {
  item: ListActivity;
}

interface FollowingListCardContentProps {
  item: ListActivity;
  list: ActivityListData;
}

const HERO_GRADIENT_FILL = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

function useListBookmark(listId: string, initialSaved: boolean) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [isSaving, setIsSaving] = useState(false);

  const serverKey = `${listId}:${initialSaved}`;
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (prevServerKey !== serverKey) {
    setPrevServerKey(serverKey);
    setIsSaved(initialSaved);
  }

  const toggle = useCallback(async () => {
    if (isSaving) return;
    const previous = isSaved;
    setIsSaved(!previous);
    setIsSaving(true);
    try {
      unwrapResult(await listService.saveUnsaveList(listId), t("saveToasts.listSaveError"));
      if (previous) void invalidateCollectionCaches(queryClient);
      if (previous) toast.success(t("saveToasts.listUnsaved"));
      else showSavedToast({ type: "list", id: listId }, t);
    } catch (error) {
      setIsSaved(previous);
      toast.error(saveErrorMessage(error as Error, t("saveToasts.listSaveError")));
    } finally {
      setIsSaving(false);
    }
  }, [isSaved, isSaving, listId, queryClient, t]);

  return { isSaved, isSaving, toggle };
}

export function FollowingListCard({ item }: FollowingListCardProps) {
  const { t } = useTranslation();
  const fullList = isActivityListData(item) ? item.data : null;
  const listId = item.data.id;

  const { data: fetchedList, isPending } = useQuery({
    queryKey: ["list-detail", listId],
    enabled: !fullList && Boolean(listId),
    retry: 1,
    queryFn: async (): Promise<ListItemDAO | null> => {
      const response = await listService.retrieveList(listId);
      if (response.error) throw response.error;
      return response.data?.data ?? null;
    },
  });

  const list = fullList ?? fetchedList;
  if (list) return <FollowingListCardContent item={item} list={list} />;

  return (
    <FollowingUnavailableCard
      account={item.account}
      actionText={t(`home.following.activity.list.${item.action}`, {
        defaultValue: t("home.following.activity.fallback"),
      })}
      name={item.data.name}
      isLoading={isPending}
      message={t("home.following.unavailableList")}
    />
  );
}

function FollowingListCardContent({ item, list }: FollowingListCardContentProps) {
  const { t } = useTranslation();
  const currentUserId = useAuthStore((state) => state.user?.id);

  const isOwnList = currentUserId === list.account?.id;
  const { isSaved, isSaving, toggle } = useListBookmark(list.id, list.is_saved);

  const firstPick = list.items[0];
  const heroImageUrl =
    resolveImageUrl(list.image_url) ?? (firstPick ? getItemImageUrl(firstPick) : null);
  const categoriesLabel = list.categories.join(" · ");
  const matchPercent =
    list.similarity != null ? clampPercent(list.similarity) : getListMatchPercent(list);
  const personalityColor = list.personality_color ?? item.account.personality_color;

  const handlePickPress = useCallback(
    (pick: Item) => {
      overlays.openPickDetail({
        data: mapItemToListItemPublic(pick, list, isOwnList),
      });
    },
    [list, isOwnList],
  );

  return (
    <View className="gap-3">
      <FollowingActivityHeader
        account={item.account}
        actionText={t(`home.following.activity.list.${item.action}`, {
          defaultValue: t("home.following.activity.fallback"),
        })}
        locationLabel={formatCityRegion(list.location)}
        right={
          isOwnList ? null : (
            <FollowingBookmarkButton
              active={isSaved}
              disabled={isSaving}
              onPress={() => void toggle()}
              accessibilityLabel={t("home.following.saveListLabel", { name: list.name })}
            />
          )
        }
      />

      <View className="overflow-hidden rounded-2xl border border-gray-200 bg-soft dark:border-dk-border dark:bg-dk-card/60">
        <Pressable
          onPress={() => useListDetailModalStore.getState().open(list.id)}
          accessibilityRole="button"
          accessibilityLabel={list.name}
          className="cursor-pointer"
        >
          {heroImageUrl ? (
            <View className="h-28 justify-end px-3 pb-2.5">
              <Image
                source={{ uri: heroImageUrl }}
                className="absolute inset-0 h-full w-full"
                resizeMode="cover"
              />
              <LinearGradient
                colors={["rgba(10,7,4,0.85)", "rgba(10,7,4,0.35)", "rgba(10,7,4,0.05)"]}
                locations={[0, 0.6, 1]}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}
                style={HERO_GRADIENT_FILL}
              />
              <Text className="font-geist-semibold text-xl text-white" numberOfLines={1}>
                {list.name}
              </Text>
              {categoriesLabel ? (
                <Text className="mt-0.5 font-geist text-xs text-white/85" numberOfLines={1}>
                  {categoriesLabel}
                </Text>
              ) : null}
            </View>
          ) : (
            <View className="px-3 pt-3">
              <Text
                className="font-geist-semibold text-lg text-ink dark:text-dk-text"
                numberOfLines={2}
              >
                {list.name}
              </Text>
              {categoriesLabel ? (
                <Text
                  className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted"
                  numberOfLines={1}
                >
                  {categoriesLabel}
                </Text>
              ) : null}
            </View>
          )}
        </Pressable>

        <ListPickSection
          items={list.items}
          listId={list.id}
          personalityColor={personalityColor}
          fallbackCity={list.location?.city}
          onPickPress={handlePickPress}
          className="mx-2.5 mt-2.5 border border-gray-200 dark:border-dk-line/60"
        />

        <View className="flex-row items-center justify-between px-3 pb-3 pt-2.5">
          <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
            {formatRelativeTime(item.created_at)}
          </Text>
          {matchPercent != null && !isOwnList ? (
            <PersonalityMatchPill percent={matchPercent} size="md" />
          ) : null}
        </View>
      </View>
    </View>
  );
}
