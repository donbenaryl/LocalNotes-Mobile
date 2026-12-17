import { Pressable, Text, View } from "react-native";
import { Bookmark, Heart, Send } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/utils/cn";

interface EngagementRowProps {
  ownerId?: string;
  ownerName?: string;
  ownerImage?: string;
  isLiked: boolean;
  likes: number;
  isLiking: boolean;
  isSaved: boolean;
  saves: number;
  isSaving: boolean;
  /** Bookmark is shown but inert (e.g. your own collection). */
  saveDisabled?: boolean;
  /** Hides the share icon when sharing isn't possible. */
  showShare?: boolean;
  iconMuted: string;
  iconBrand: string;
  likeLabel: string;
  saveLabel: string;
  shareLabel: string;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
}

/** Avatar, like and save counters, and share: the action row shared by pick and collection cards. */
export function EngagementRow({
  ownerId,
  ownerName,
  ownerImage,
  isLiked,
  likes,
  isLiking,
  isSaved,
  saves,
  isSaving,
  saveDisabled = false,
  showShare = true,
  iconMuted,
  iconBrand,
  likeLabel,
  saveLabel,
  shareLabel,
  onLike,
  onSave,
  onShare,
}: EngagementRowProps) {
  const saveBusy = isSaving || saveDisabled;
  return (
    <View className="flex-row items-center justify-between gap-2 pt-1">
      <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
        {ownerName ? (
          <Avatar name={ownerName} src={ownerImage} size="xs2" userId={ownerId} />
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
              isLiked ? "text-brand dark:text-dk-text" : "text-gray-500 dark:text-dk-muted",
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
          disabled={saveBusy}
          accessibilityRole="button"
          accessibilityLabel={saveLabel}
          accessibilityState={{ disabled: saveBusy, selected: isSaved }}
          className="cursor-pointer ml-2 flex-row items-center gap-1.5"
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
              isSaved ? "text-brand dark:text-dk-text" : "text-gray-500 dark:text-dk-muted",
            )}
          >
            {saves}
          </Text>
        </Pressable>
      </View>

      {showShare ? (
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
      ) : null}
    </View>
  );
}
