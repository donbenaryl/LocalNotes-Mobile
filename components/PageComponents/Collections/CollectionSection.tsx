import { type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";

interface CollectionSectionProps {
  title: string;
  hiddenCount: number;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** A titled group of collection members; collapsed to one row with "Show N more". */
export function CollectionSection({
  title,
  hiddenCount,
  expanded,
  onToggle,
  children,
}: CollectionSectionProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const canToggle = hiddenCount > 0;
  const toggleLabel = expanded
    ? t("collections.detail.showLess")
    : t("collections.detail.showMore", { count: hiddenCount });
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-geist-bold text-xl text-ink dark:text-dk-text">
          {title}
        </Text>
        {canToggle ? (
          <Pressable
            onPress={onToggle}
            accessibilityRole="button"
            accessibilityLabel={toggleLabel}
            accessibilityState={{ expanded }}
            className="cursor-pointer flex-row items-center gap-1"
            hitSlop={8}
          >
            <Text className="font-geist-semibold text-md text-ink dark:text-dk-text">
              {toggleLabel}
            </Text>
            <Chevron size={16} color={iconColor} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}
