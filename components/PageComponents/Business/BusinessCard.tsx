import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { Bookmark, Send } from "lucide-react-native";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ShareToUsersSheet } from "@/components/ui/ShareToUsersSheet";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { useBusinessFollow } from "@/hooks/useBusinessFollow";
import type { BusinessItemDAO } from "@/http/business-api/types";
import { brandColor } from "@/constants/colors";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { withViewOrigin } from "@/utils/viewTracking";

interface BusinessCardProps {
  data: BusinessItemDAO;
  onPress?: () => void;
  onFollowChange?: (id: string, isFollowed: boolean) => void;
}

function formatBranchCity(data: BusinessItemDAO): string | null {
  const branch = data.branches?.[0];
  const location = branch?.location ?? data.location;
  if (!location?.city) return null;
  return location.region
    ? `${location.city}, ${location.region}`
    : location.city;
}

export function BusinessCard({
  data,
  onPress,
  onFollowChange,
}: BusinessCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColor = isDark ? "#CFC7BB" : "#6C727F";
  const iconBrand = brandColor(isDark);
  const { isFollowed, isToggling, toggle } = useBusinessFollow(
    data.id,
    data.is_followed ?? false,
    onFollowChange,
  );
  const [shareOpen, setShareOpen] = useState(false);

  const logoUri = data.logo ? resolveImageUrl(data.logo) ?? data.logo : null;
  const cityLabel = formatBranchCity(data);
  const extraBranches =
    (data.branches?.length ?? 0) > 1 ? data.branches!.length - 1 : 0;

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    router.push(withViewOrigin(`/business/${data.id}`, "search") as never);
  };

  return (
    <>
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        className="cursor-pointer"
      >
        <WhiteBox className="flex-row items-center gap-3 p-3">
          <View className="h-12 w-12 overflow-hidden rounded-[10px] bg-soft dark:bg-dk-card">
            {logoUri ? (
              <Image
                source={{ uri: logoUri }}
                className="h-full w-full"
                resizeMode="cover"
              />
            ) : (
              <View className="h-full w-full items-center justify-center">
                <Text className="font-geist-bold text-base text-gray-400">
                  {data.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <View className="min-w-0 flex-1">
            {data.business_type ? (
              <Text
                className="font-geist-semibold text-[10px] uppercase tracking-wide text-gray-400 dark:text-dk-faint"
                numberOfLines={1}
              >
                {data.business_type}
              </Text>
            ) : null}

            <Text
              className="mt-0.5 font-geist-bold text-[13.5px] text-ink dark:text-dk-text"
              numberOfLines={1}
            >
              {data.name}
            </Text>

            {data.bio ? (
              <Text
                className="mt-0.5 font-geist text-[11.5px] text-gray-500 dark:text-dk-muted"
                numberOfLines={1}
              >
                {data.bio}
              </Text>
            ) : cityLabel ? (
              <Text
                className="mt-0.5 font-geist text-[11.5px] text-gray-500 dark:text-dk-muted"
                numberOfLines={1}
              >
                {cityLabel}
                {extraBranches > 0
                  ? ` · ${t("search.business.moreBranches", { count: extraBranches })}`
                  : ""}
              </Text>
            ) : null}

            {typeof data.list_count === "number" && data.list_count > 0 ? (
              <Text className="mt-1 font-geist-medium text-[11px] text-emerald-600 dark:text-emerald-400">
                ↑ {t("search.business.listsCount", { count: data.list_count })}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              void toggle();
            }}
            disabled={isToggling}
            accessibilityRole="button"
            accessibilityLabel={
              isFollowed
                ? t("search.business.following")
                : t("search.business.follow")
            }
            className={`h-[34px] w-[34px] items-center justify-center rounded-lg cursor-pointer ${
              isFollowed
                ? "bg-brand-tint dark:bg-brand/20"
                : "bg-soft dark:bg-dk-card"
            }`}
          >
            {isToggling ? (
              <ActivityIndicator size="small" color={iconBrand} />
            ) : (
              <Bookmark
                size={16}
                color={isFollowed ? iconBrand : iconColor}
                fill={isFollowed ? iconBrand : "transparent"}
              />
            )}
          </Pressable>

          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              setShareOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={t("profile.info.shareBusiness")}
            className="h-[34px] w-[34px] shrink-0 items-center justify-center cursor-pointer"
            hitSlop={4}
          >
            <Send size={16} color={iconColor} />
          </Pressable>
        </WhiteBox>
      </Pressable>

      <ShareToUsersSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        target={{ kind: "business", businessId: data.id }}
        shareInfo={{
          title: data.name,
          subtitle: data.bio ?? undefined,
          imageUrl: logoUri,
        }}
      />
    </>
  );
}
