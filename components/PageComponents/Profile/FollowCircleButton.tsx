import { Pressable } from "react-native";
import { Check, Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { cn } from "@/utils/cn";

interface FollowCircleButtonProps {
  isFollowed: boolean;
  isLoading?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}

export function FollowCircleButton({
  isFollowed,
  isLoading = false,
  onPress,
  accessibilityLabel,
}: FollowCircleButtonProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Filled state inverts the page ink; followed state is a quiet neutral chip.
  const plusColor = isDark ? ICON_COLOR_LIGHT : ICON_COLOR_DARK;
  const checkColor = isDark ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;

  return (
    <Pressable
      onPress={onPress}
      disabled={isLoading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isFollowed, busy: isLoading }}
      hitSlop={6}
      className={cn(
        "h-11 w-11 cursor-pointer items-center justify-center rounded-full",
        isFollowed ? "bg-gray-100 dark:bg-dk-elevated" : "bg-ink dark:bg-dk-text",
        isLoading ? "opacity-50" : "active:opacity-70",
      )}
    >
      {isFollowed ? (
        <Check size={20} color={checkColor} strokeWidth={2.4} />
      ) : (
        <Plus size={22} color={plusColor} strokeWidth={2.4} />
      )}
    </Pressable>
  );
}
