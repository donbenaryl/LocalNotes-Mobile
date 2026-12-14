import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, { LinearTransition } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/ui/Avatar";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { FollowButton } from "@/components/ui/FollowButton";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { useUserFollow } from "@/hooks/useUserFollow";
import type { UnifiedSearchPersonDAO } from "@/http/search-api/type";
import { resolveOptimisticFollowerCount } from "@/utils/followerCount";
import { resolveImageUrl } from "@/utils/httpHelpers";
import {
  getPersonalityGradientColors,
  getPersonalityRoleColor,
} from "@/utils/personalityRing";
import { getMatchPercentColor, getPeopleMatchPercent } from "@/utils/matchScore";
import { resolveUserLabels } from "@/utils/userDisplayName";
import { withViewOrigin } from "@/utils/viewTracking";

interface PeopleCardProps {
  data: UnifiedSearchPersonDAO;
  onPress?: () => void;
}

export function PeopleCard({ data, onPress }: PeopleCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const role = data.personality_name ?? "";
  const matchValue = getPeopleMatchPercent(data);
  const roleColor = getPersonalityRoleColor(role);
  const matchColor = getMatchPercentColor(matchValue ?? 0);
  const gradientColors = getPersonalityGradientColors(data.personality_color);
  const displayName = resolveUserLabels(data).primary;
  const blurb =
    data.personality_description?.trim() || data.bio?.trim() || "";
  const avatarSrc = data.profile_image_url
    ? resolveImageUrl(data.profile_image_url) ?? data.profile_image_url
    : undefined;
  const initialIsFollowed = data.is_followed ?? false;
  const {
    isFollowed,
    isLoading: isFollowLoading,
    toggle: toggleFollow,
  } = useUserFollow(data.id, initialIsFollowed);
  const followersCount = resolveOptimisticFollowerCount(
    data.followers_count ?? 0,
    initialIsFollowed,
    isFollowed,
  );

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    router.push(withViewOrigin(`/profile/${data.id}`, "search") as never);
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      className="cursor-pointer"
    >
      <WhiteBox className="gap-2 p-3">
        <View className="flex-row items-start gap-3">
          <Avatar
            name={displayName}
            src={avatarSrc}
            userId={data.id}
            viewOrigin="search"
            size="md"
            gradientColors={gradientColors}
          />

          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2 pr-1">
              <View className="min-w-0 flex-1">
                <Text
                  className="font-geist-bold text-[13.5px] text-ink dark:text-dk-text"
                  numberOfLines={1}
                >
                  {displayName}
                </Text>
                {role ? (
                  <Text
                    className="mt-0.5 font-geist-medium text-[11px]"
                    style={{ color: roleColor }}
                    numberOfLines={1}
                  >
                    {role}
                  </Text>
                ) : null}
              </View>

              {matchValue != null && matchValue > 0 ? (
                <View
                  className="shrink-0 rounded-[5px] px-1.5 py-0.5"
                  style={{ backgroundColor: `${matchColor}24` }}
                >
                  <Text
                    className="font-geist-bold text-[9.5px] leading-3"
                    style={{ color: matchColor }}
                  >
                    {matchValue}%
                  </Text>
                </View>
              ) : null}
            </View>

            {blurb ? (
              <ExpandableText
                numberOfLines={2}
                surface="card"
                toggleBackgroundClassName="bg-card dark:bg-dk-card"
                className="mt-1.5 font-fraunces text-[12px] italic leading-[16px] text-gray-600 dark:text-dk-body"
              >
                {blurb}
              </ExpandableText>
            ) : null}

            <Animated.View layout={LinearTransition.duration(220)}>
              <View className="mt-2 flex-row items-center justify-between gap-2">
                <Text
                  className="min-w-0 flex-1 font-geist text-[11px] text-gray-500 dark:text-dk-muted"
                  numberOfLines={1}
                >
                  {t("search.people.stats", {
                    lists: t("search.people.listsCount", {
                      count: data.list_count ?? 0,
                    }),
                    followers: t("search.people.followersCount", {
                      count: followersCount,
                    }),
                  })}
                </Text>
                <FollowButton
                  userId={data.id}
                  initialIsFollowed={initialIsFollowed}
                  isFollowed={isFollowed}
                  onToggle={toggleFollow}
                  loading={isFollowLoading}
                  displayName={displayName}
                />
              </View>
            </Animated.View>
          </View>
        </View>
      </WhiteBox>
    </Pressable>
  );
}
