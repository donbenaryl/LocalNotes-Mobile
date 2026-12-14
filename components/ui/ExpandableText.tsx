import { useState } from "react";
import { Text, View } from "react-native";
import type { StyleProp, TextStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { LinearTransition } from "react-native-reanimated";
import { ClickableText } from "@/components/ui/ClickableText";
import {
  hexToRgba,
  resolveExpandableFadeColor,
  type ExpandableTextSurface,
} from "@/utils/expandableText";
import { cn } from "@/utils/cn";

const TRANSITION = LinearTransition.duration(220);
/** Horizontal fade width before the inline "more" control. */
const FADE_WIDTH = 36;

interface ExpandableTextProps {
  children: string;
  /** Lines shown while collapsed. */
  numberOfLines?: number;
  /** Classes for the text itself. */
  className?: string;
  style?: StyleProp<TextStyle>;
  /** Classes for the "More" / "Less" toggle label. */
  toggleClassName?: string;
  /**
   * Background matching the parent surface so the collapsed "more" chip
   * covers the truncated text under it.
   */
  toggleBackgroundClassName?: string;
  /**
   * Surface the last-line fade blends into. Defaults to `page`.
   * Prefer this over a raw hex so light/dark stay in sync.
   */
  surface?: ExpandableTextSurface;
  /** Optional hex override for the fade (skips `surface` resolution). */
  fadeToColor?: string;
}

/**
 * Text clamped to `numberOfLines` with a last-line fade into an inline
 * "more" (`ClickableText`). Expanded "less" sits on the following line.
 * The toggle only appears when the text overflows, and captures its own
 * press so a parent Pressable (e.g. a card) doesn't fire.
 *
 * Truncation is detected by comparing clamped vs full height via
 * `onLayout`. Reanimated layout transitions animate height changes;
 * siblings below that should slide need `layout={LinearTransition...}`
 * too (see PeopleCard).
 */
export function ExpandableText({
  children,
  numberOfLines = 2,
  className,
  style,
  toggleClassName,
  toggleBackgroundClassName,
  surface = "page",
  fadeToColor,
}: ExpandableTextProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const [expanded, setExpanded] = useState(false);
  const [clampedHeight, setClampedHeight] = useState(0);
  const [fullHeight, setFullHeight] = useState(0);

  // New text in a reused instance (list recycling): drop stale state.
  const [prevChildren, setPrevChildren] = useState(children);
  if (prevChildren !== children) {
    setPrevChildren(children);
    setExpanded(false);
    setClampedHeight(0);
    setFullHeight(0);
  }

  const truncatable = clampedHeight > 0 && fullHeight > clampedHeight + 1;
  const moreLabel = t("common.showMore");
  const lessLabel = t("common.showLess");
  const fadeColor =
    fadeToColor ?? resolveExpandableFadeColor(surface, isDark);
  const handleToggle = () => setExpanded((v) => !v);

  return (
    <Animated.View layout={TRANSITION} className="relative">
      <Text
        className={className}
        style={style}
        numberOfLines={expanded ? undefined : numberOfLines}
        onLayout={(e) => {
          if (!expanded) setClampedHeight(e.nativeEvent.layout.height);
        }}
      >
        {children}
      </Text>
      <Text
        className={cn("absolute left-0 right-0 opacity-0", className)}
        style={style}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(e) => setFullHeight(e.nativeEvent.layout.height)}
      >
        {children}
      </Text>

      {truncatable && !expanded ? (
        <View
          pointerEvents="box-none"
          className="absolute bottom-0 right-0 flex-row items-stretch"
        >
          <LinearGradient
            colors={[hexToRgba(fadeColor, 0), fadeColor]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ width: FADE_WIDTH }}
            pointerEvents="none"
          />
          <ClickableText
            onPress={handleToggle}
            accessibilityState={{ expanded: false }}
            className={cn("pl-0.5", toggleBackgroundClassName)}
            textClassName={cn("text-[12px] font-geist-bold", toggleClassName)}
          >
            {moreLabel}
          </ClickableText>
        </View>
      ) : null}

      {truncatable && expanded ? (
        <ClickableText
          onPress={handleToggle}
          accessibilityState={{ expanded: true }}
          className="mt-1"
          textClassName={cn("text-[12px] font-geist-bold", toggleClassName)}
        >
          {lessLabel}
        </ClickableText>
      ) : null}
    </Animated.View>
  );
}
