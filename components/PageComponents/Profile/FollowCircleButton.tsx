import { Pressable } from "react-native";
import { Check, Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { cn } from "@/utils/cn";

export type FollowCircleButtonSize = "sm" | "md";

const SIZE_STYLES: Record<
  FollowCircleButtonSize,
  { container: string; check: number; plus: number }
> = {
  sm: { container: "h-8 w-8", check: 14, plus: 16 },
  md: { container: "h-11 w-11", check: 20, plus: 22 },
};

interface FollowCircleButtonProps {
  isFollowed: boolean;
  isLoading?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  size?: FollowCircleButtonSize;
}

export function FollowCircleButton({
  isFollowed,
  isLoading = false,
  onPress,
  accessibilityLabel,
  size = "md",
}: FollowCircleButtonProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Filled state inverts the page ink; followed state is a quiet neutral chip.
  const plusColor = isDark ? ICON_COLOR_LIGHT : ICON_COLOR_DARK;
  const checkColor = isDark ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const sizeStyles = SIZE_STYLES[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={isLoading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isFollowed, busy: isLoading }}
      hitSlop={6}
      className={cn(
        "cursor-pointer items-center justify-center rounded-full",
        sizeStyles.container,
        isFollowed ? "bg-gray-100 dark:bg-dk-elevated" : "bg-ink dark:bg-dk-text",
        isLoading ? "opacity-50" : "active:opacity-70",
      )}
    >
      {isFollowed ? (
        <Check size={sizeStyles.check} color={checkColor} strokeWidth={2.4} />
      ) : (
        <Plus size={sizeStyles.plus} color={plusColor} strokeWidth={2.4} />
      )}
    </Pressable>
  );
}
