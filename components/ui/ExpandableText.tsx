import { useState } from "react";
import { Text } from "react-native";
import type { StyleProp, TextStyle } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { LinearTransition } from "react-native-reanimated";
import { ClickableText } from "@/components/ui/ClickableText";
import { cn } from "@/utils/cn";

const TRANSITION = LinearTransition.duration(220);

interface ExpandableTextProps {
  children: string;
  /** Lines shown while collapsed. */
  numberOfLines?: number;
  /** Classes for the text itself. */
  className?: string;
  style?: StyleProp<TextStyle>;
  /** Classes for the "More" / "Less" toggle. */
  toggleClassName?: string;
}

/**
 * Text clamped to `numberOfLines` with a tappable "More" / "Less" toggle.
 * The toggle only appears when the text is actually truncated, and it
 * captures its own press so a parent Pressable (e.g. a card) doesn't fire.
 *
 * Truncation is detected by comparing the clamped height with the height of
 * a hidden, unclamped copy (`onLayout` works on iOS, Android and Web, unlike
 * `onTextLayout`). The text itself is never clipped or hidden: toggling just
 * swaps the line clamp, and Reanimated layout transitions animate the
 * resulting position change (this wrapper, the toggle). Siblings below that
 * should slide instead of jump need `layout={LinearTransition...}` too (see
 * PeopleCard). Reanimated is used because `LayoutAnimation` doesn't animate
 * on Android with the New Architecture.
 */
export function ExpandableText({
  children,
  numberOfLines = 2,
  className,
  style,
  toggleClassName,
}: ExpandableTextProps) {
  const { t } = useTranslation();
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

  const handleToggle = () => setExpanded((v) => !v);

  return (
    <Animated.View layout={TRANSITION}>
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
      {truncatable ? (
        <ClickableText
          onPress={handleToggle}
          className="mt-1"
          textClassName={cn("text-[12px]", toggleClassName)}
          accessibilityState={{ expanded }}
        >
          {expanded ? t("common.showLess") : t("common.showMore")}
        </ClickableText>
      ) : null}
    </Animated.View>
  );
}
