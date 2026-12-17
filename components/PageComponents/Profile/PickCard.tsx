import { memo, useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  BadgeCheck,
  Bookmark,
  Edit,
  Flag,
  Heart,
  Play,
  Send,
  Trash2,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { usePickSave } from "@/hooks/usePickSave";
import { patchPickCaches } from "@/utils/pickCachePatch";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { CardHero } from "@/components/ui/CardHero";
import {
  CardOptionsMenu,
  type CardOptionsMenuItem,
} from "@/components/ui/CardOptionsMenu";
import { PersonalityMatchPill } from "@/components/ui/PersonalityMatchPill";
import { brandColor } from "@/constants/colors";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { pickCoverImageUrl, pickCoverIsVideo } from "@/utils/pickVideoMedia";
import { getEmbeddedMatchPercent } from "@/utils/matchScore";
import { resolveUserLabels } from "@/utils/userDisplayName";
import listService from "@/http/list-api/list.service";
import { overlays } from "@/stores/useOverlayStore";
import { useToastStore } from "@/stores/useToastStore";
import type { ListItemPublic } from "@/http/list-api/types";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { cn } from "@/utils/cn";
import { isOthersCategoryName } from "@/utils/listCategories";
import type { ViewOrigin } from "@/http/types";

function formatCategoryName(
  category: string,
  othersName: ListItemPublic["others_name"],
): string {
  return isOthersCategoryName(category) ? (othersName ?? category) : category;
}

interface PickCardProps {
  data: ListItemPublic;
  onRefresh?: () => void;
  readOnly?: boolean;
  viewOrigin?: ViewOrigin;
  /** Appended to the options menu (e.g. collection Move / Remove). */
  extraMenuItems?: CardOptionsMenuItem[];
}

function PickCardCategoriesScroll({
  categories,
  othersName,
  textClassName,
}: {
  categories: string[];
  othersName: ListItemPublic["others_name"];
  textClassName: string;
}) {
  if (categories.length === 0) return null;

  const label = categories
    .map((category) => formatCategoryName(category, othersName))
    .join(" · ");

  // Plain text: a nested horizontal gesture-handler ScrollView per card is too
  // costly on long, non-virtualized feeds.
  return (
    <Text className={textClassName} numberOfLines={1}>
      {label}
    </Text>
  );
}

interface PickCardOwnerRowProps {
  data: ListItemPublic;
  isLiked: boolean;
  likes: number;
  isLiking: boolean;
  iconMuted: string;
  iconBrand: string;
  likeLabel: string;
  shareLabel: string;
  isSaved: boolean;
  saves: number;
  isSaving: boolean;
  saveLabel: string;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
}

function PickCardOwnerRow({
  data,
  isLiked,
  likes,
  isLiking,
  iconMuted,
  iconBrand,
  likeLabel,
  shareLabel,
  isSaved,
  saves,
  isSaving,
  saveLabel,
  onLike,
  onSave,
  onShare,
}: PickCardOwnerRowProps) {
  const ownerLabels = data.owner ? resolveUserLabels(data.owner) : null;

  return (
    <View className="flex-row items-center justify-between gap-2 pt-1">
      <View className="flex-row items-center gap-1.5 min-w-0 flex-1">
        {data.owner && ownerLabels ? (
          <Avatar
            name={ownerLabels.primary}
            src={resolveImageUrl(data.owner.profile_image) ?? undefined}
            size="xs2"
            userId={data.owner.id}
          />
        ) : null}
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onLike();
          }}
          disabled={isLiking}
          accessibilityRole="button"
          accessibilityLabel={likeLabel}
          accessibilityState={{ disabled: isLiking, selected: isLiked }}
          className="cursor-pointer flex-row items-center gap-1.5"
          hitSlop={4}
        >
          <Heart
            size={18}
            color={isLiked ? iconBrand : iconMuted}
            fill={isLiked ? iconBrand : "transparent"}
          />
          <Text
            className={cn(
              "font-geist-semibold text-md",
              isLiked
                ? "text-brand dark:text-dk-text"
                : "text-gray-500 dark:text-dk-muted",
            )}
          >
            {likes}
          </Text>
        </Pressable>
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onSave();
          }}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel={saveLabel}
          accessibilityState={{ disabled: isSaving, selected: isSaved }}
          className="cursor-pointer flex-row items-center gap-1.5 ml-2"
          hitSlop={4}
        >
          <Bookmark
            size={18}
            color={isSaved ? iconBrand : iconMuted}
            fill={isSaved ? iconBrand : "transparent"}
          />
          <Text
            className={cn(
              "font-geist-semibold text-md",
              isSaved
                ? "text-brand dark:text-dk-text"
                : "text-gray-500 dark:text-dk-muted",
            )}
          >
            {saves}
          </Text>
        </Pressable>
      </View>

      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          onShare();
        }}
        accessibilityRole="button"
        accessibilityLabel={shareLabel}
        className="cursor-pointer shrink-0"
        hitSlop={4}
      >
        <Send size={18} color={iconMuted} />
      </Pressable>
    </View>
  );
}

interface PickCardBodyProps {
  data: ListItemPublic;
  padForMatchOverlay?: boolean;
  onOpenDetail: () => void;
  isLiked: boolean;
  likes: number;
  isLiking: boolean;
  iconMuted: string;
  iconBrand: string;
  likeLabel: string;
  shareLabel: string;
  isSaved: boolean;
  saves: number;
  isSaving: boolean;
  saveLabel: string;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
}

function PickCardBody({
  data,
  padForMatchOverlay = false,
  onOpenDetail,
  isLiked,
  likes,
  isLiking,
  iconMuted,
  iconBrand,
  likeLabel,
  shareLabel,
  isSaved,
  saves,
  isSaving,
  saveLabel,
  onLike,
  onSave,
  onShare,
}: PickCardBodyProps) {
  const { colorScheme } = useColorScheme();
  // Feeds show a still only: the first photo, or the video thumbnail (never a player).
  const heroImageUrl = pickCoverImageUrl(data);
  const heroIsVideo = pickCoverIsVideo(data);

  const showTitleInBody = !heroImageUrl && Boolean(data.business_name);
  const showCategoriesInBody = !heroImageUrl && data.categories.length > 0;

  const bodyPaddingClass =
    !heroImageUrl && padForMatchOverlay ? "p-3 pt-10 gap-1" : "p-3 gap-1";

  const verifiedBadge = data.is_verified ? (
    <BadgeCheck size={14} color={colorScheme === "dark" ? "#FFFFFF" : "#1A1714"} />
  ) : null;

  return (
    <View className="w-full">
      {heroImageUrl ? (
        <CardHero
          imageUrl={heroImageUrl}
          title={data.business_name ?? ""}
          onPress={onOpenDetail}
          titleAccessory={verifiedBadge}
          topLeft={
            heroIsVideo ? (
              <View className="h-8 w-8 items-center justify-center rounded-full bg-black/55">
                <Play size={14} color="#FFF" fill="#FFF" />
              </View>
            ) : undefined
          }
          subtitleNode={
            data.categories.length > 0 ? (
              <PickCardCategoriesScroll
                categories={data.categories}
                othersName={data.others_name}
                textClassName="text-sm text-white"
              />
            ) : undefined
          }
          tintFromImage={false}
          aspectClassName="aspect-[16/12] rounded-t-2xl"
          titleSize="text-2xl"
          subtitleSize="text-sm"
        />
      ) : null}

      <View className={bodyPaddingClass}>
        {showTitleInBody ? (
          <View className="flex-row items-center gap-1.5 pr-10">
            <Text
              className="text-sm font-geist-medium text-ink dark:text-dk-text flex-1"
              numberOfLines={1}
            >
              {data.business_name}
            </Text>
            {verifiedBadge}
          </View>
        ) : null}

        {showCategoriesInBody ? (
          <PickCardCategoriesScroll
            categories={data.categories}
            othersName={data.others_name}
            textClassName="text-xs text-gray-400 dark:text-dk-faint"
          />
        ) : null}

        <View className="gap-1">
          {data.tags.length > 0 && (
            <View className="flex-row flex-wrap items-center gap-1 border-b border-gray-200 dark:border-dk-border pb-3">
              {data.tags.map((tag) => (
                <Badge key={tag.id} label={tag.name} variant="primary" />
              ))}
            </View>
          )}

          <PickCardOwnerRow
            data={data}
            isLiked={isLiked}
            likes={likes}
            isLiking={isLiking}
            iconMuted={iconMuted}
            iconBrand={iconBrand}
            likeLabel={likeLabel}
            shareLabel={shareLabel}
            isSaved={isSaved}
            saves={saves}
            isSaving={isSaving}
            saveLabel={saveLabel}
            onLike={onLike}
            onSave={onSave}
            onShare={onShare}
          />
        </View>
      </View>
    </View>
  );
}

function PickCardImpl({
  data,
  onRefresh,
  readOnly = false,
  viewOrigin,
  extraMenuItems,
}: PickCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const canManage = !readOnly && data.is_owner;
  // Hidden on your own picks; otherwise shown; a missing score renders nothing (pill returns null).
  const showMatch = !data.is_owner;
  const personalityMatch = getEmbeddedMatchPercent(data.owner);
  const shareTitle =
    data.business_name?.trim() || t("profile.picks.untitled");
  const primaryImageUrl = pickCoverImageUrl(data);
  const isDark = colorScheme === "dark";
  const iconMuted = isDark ? "#A79E92" : "#4b4f57";
  const iconBrand = brandColor(isDark);

  const [isDeleting, setIsDeleting] = useState(false);
  const [isLiked, setIsLiked] = useState(data.is_liked ?? false);
  const [likes, setLikes] = useState(data.likes ?? 0);
  const [isLiking, setIsLiking] = useState(false);

  const { isSaved, saves, isSaving, toggleSave } = usePickSave(data);

  const likeKey = `${data.id}:${data.is_liked ?? false}:${data.likes ?? 0}`;
  const [prevLikeKey, setPrevLikeKey] = useState(likeKey);
  if (prevLikeKey !== likeKey) {
    setPrevLikeKey(likeKey);
    setIsLiked(data.is_liked ?? false);
    setLikes(data.likes ?? 0);
  }

  const openDetail = useCallback(
    () => overlays.openPickDetail({ data, viewOrigin }),
    [data, viewOrigin],
  );
  const openShare = useCallback(
    () =>
      overlays.openShare({
        target: data.id ? { kind: "pick", itemId: data.id } : null,
        shareInfo: {
          title: shareTitle,
          subtitle: data.description ?? undefined,
          imageUrl: primaryImageUrl,
        },
      }),
    [data.id, data.description, shareTitle, primaryImageUrl],
  );

  const handleDelete = useCallback(async () => {
    setIsDeleting(true);
    const { error, data: response } = await listService.deleteListItem(data.id);
    setIsDeleting(false);

    if (error) {
      const body =
        (response as unknown as { lists?: { name: string }[]; message?: string }) ?? {};
      const listNames = body.lists?.map((l) => l.name).join(", ");
      showToast({
        type: "error",
        message: listNames
          ? t("profile.picks.deleteInUse", { lists: listNames })
          : (error.message ?? t("profile.picks.deleteError")),
      });
      return;
    }

    onRefresh?.();
  }, [data.id, onRefresh, showToast, t]);

  const applyLikePatch = useCallback(
    (nextLiked: boolean, nextLikes: number) => {
      patchPickCaches(queryClient, data.id, {
        is_liked: nextLiked,
        likes: nextLikes,
      });
    },
    [data.id, queryClient],
  );

  const handleLike = useCallback(async () => {
    if (isLiking) return;

    setIsLiking(true);
    const previousLiked = isLiked;
    const previousLikes = likes;
    const nextLiked = !previousLiked;
    const nextLikes = nextLiked
      ? previousLikes + 1
      : Math.max(0, previousLikes - 1);

    setIsLiked(nextLiked);
    setLikes(nextLikes);
    applyLikePatch(nextLiked, nextLikes);

    try {
      const { error } = await listService.likeUnlikeListItem(data.id);
      if (error) {
        throw new Error(error.message);
      }
    } catch (error) {
      console.error("Failed to toggle pick like:", error);
      setIsLiked(previousLiked);
      setLikes(previousLikes);
      applyLikePatch(previousLiked, previousLikes);
    } finally {
      setIsLiking(false);
    }
  }, [applyLikePatch, data.id, isLiked, isLiking, likes]);

  const menuItems = useMemo((): CardOptionsMenuItem[] => {
    if (canManage) {
      return [
        {
          kind: "action",
          key: "edit",
          label: t("profile.lists.edit"),
          icon: Edit,
          onPress: () =>
            overlays.openPickEdit({ pick: data, onUpdated: onRefresh }),
        },
        {
          kind: "action",
          key: "delete",
          label: t("profile.lists.delete"),
          icon: Trash2,
          variant: "destructive",
          onPress: () =>
            overlays.confirmDelete({
              title: t("profile.picks.deletePickTitle"),
              message: t("profile.picks.deletePickMessage"),
              onConfirm: handleDelete,
            }),
        },
        ...(extraMenuItems ?? []),
      ];
    }

    const items: CardOptionsMenuItem[] = [];

    if (!data.is_owner && data.owner) {
      items.push({
        kind: "action",
        key: "report",
        label: t("listDetail.report"),
        icon: Flag,
        variant: "destructive",
        onPress: () => {
          if (!data.owner) return;
          overlays.openReport({
            userId: data.owner.id,
            displayName: resolveUserLabels(data.owner).primary,
            contentType: "pick",
            contentId: data.id,
          });
        },
      });
    }

    return extraMenuItems ? [...items, ...extraMenuItems] : items;
  }, [
    canManage,
    data,
    extraMenuItems,
    handleDelete,
    onRefresh,
    t,
  ]);

  return (
    <>
      <Pressable
        onPress={openDetail}
        accessibilityRole="button"
        accessibilityLabel={data.business_name ?? data.description ?? undefined}
        className="w-full cursor-pointer"
      >
        <WhiteBox className="p-0">
          <PickCardBody
            data={data}
            padForMatchOverlay={showMatch}
            onOpenDetail={openDetail}
            isLiked={isLiked}
            likes={likes}
            isLiking={isLiking}
            iconMuted={iconMuted}
            iconBrand={iconBrand}
            likeLabel={isLiked ? t("listDetail.liked") : t("listDetail.like")}
            shareLabel={t("listDetail.share")}
            isSaved={isSaved}
            saves={saves}
            isSaving={isSaving}
            saveLabel={isSaved ? t("profile.picks.saved") : t("profile.picks.save")}
            onSave={() => void toggleSave()}
            onLike={() => void handleLike()}
            onShare={openShare}
          />

          {showMatch ? (
            <View className="absolute left-2 top-2 z-10" pointerEvents="none">
              <PersonalityMatchPill
                variant="overlayCompact"
                percent={personalityMatch}
              />
            </View>
          ) : null}

          {menuItems.length > 0 ? (
            <View className="absolute right-2 top-2 z-10 rounded-full bg-white/90 dark:bg-dk-page/80">
              <CardOptionsMenu items={menuItems} isDeleting={isDeleting} />
            </View>
          ) : null}
        </WhiteBox>
      </Pressable>

    </>
  );
}

export const PickCard = memo(PickCardImpl);
