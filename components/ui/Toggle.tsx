import { useState } from "react";
import type { LucideIcon } from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { cn } from "@/utils/cn";
import { distributeFullWidthToggleSizes } from "@/utils/toggleFullWidthLayout";

/** Matches `p-1` on the toggle track. */
const TRACK_PADDING = 4;
/** Matches `gap-0.5` between segments. */
const TRACK_GAP = 2;

const ACTIVE_SHADOW = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 2,
  elevation: 1,
} as const;

const THUMB_SHADOW = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.12,
  shadowRadius: 2,
  elevation: 2,
} as const;

export interface ToggleOption<T extends string> {
  value: T;
  label?: string;
  icon?: LucideIcon;
}

interface ToggleProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: ToggleOption<T>[];
  className?: string;
  /** When true, label options expand equally (full-width segmented control). */
  fullWidth?: boolean;
}

export function Toggle<T extends string>({
  value,
  onChange,
  options,
  className,
  fullWidth = false,
}: ToggleProps<T>) {
  const isIconOnly = options.every((option) => option.icon && !option.label);
  const [trackMinWidth, setTrackMinWidth] = useState(0);
  const [intrinsicWidths, setIntrinsicWidths] = useState<number[]>([]);

  const handleScrollLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setTrackMinWidth((current) => (current === nextWidth ? current : nextWidth));
  };

  const handleOptionMeasure = (index: number, width: number) => {
    setIntrinsicWidths((current) => {
      const next =
        current.length === options.length
          ? [...current]
          : Array.from({ length: options.length }, () => 0);
      if (next[index] === width && current.length === options.length) {
        return current;
      }
      next[index] = width;
      return next;
    });
  };

  const hasIntrinsicWidths =
    fullWidth &&
    intrinsicWidths.length === options.length &&
    intrinsicWidths.every((width) => width > 0);
  const distributedWidths =
    hasIntrinsicWidths && trackMinWidth > 0
      ? distributeFullWidthToggleSizes(
          trackMinWidth,
          intrinsicWidths,
          TRACK_GAP,
          TRACK_PADDING,
        )
      : null;

  return (
    <View className={cn("w-full max-w-full grow-0", className)}>
      {fullWidth ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute flex-row gap-0.5 opacity-0"
        >
          {options.map((option, index) => {
            const Icon = option.icon;

            return (
              <View
                key={`measure-${option.value}`}
                onLayout={(event) =>
                  handleOptionMeasure(index, event.nativeEvent.layout.width)
                }
                className={cn(
                  "rounded-full",
                  isIconOnly ? "p-1.5" : "px-4 py-2",
                )}
              >
                {Icon ? <Icon size={16} color="#1A1714" /> : null}
                {option.label ? (
                  <Text numberOfLines={1} className="text-xs font-geist-bold">
                    {option.label}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={fullWidth ? handleScrollLayout : undefined}
        className="w-full max-w-full grow-0"
        contentContainerClassName={fullWidth ? "grow" : undefined}
      >
        <View
          className={cn(
            "flex-row flex-nowrap gap-0.5 rounded-full bg-soft p-1 dark:bg-dk-card",
            fullWidth ? "min-w-full" : "self-start",
          )}
          style={
            fullWidth && trackMinWidth > 0
              ? { minWidth: trackMinWidth }
              : undefined
          }
        >
          {options.map((option, index) => {
            const isActive = option.value === value;
            const Icon = option.icon;
            const distributedWidth = distributedWidths?.[index];

            return (
              <Pressable
                key={option.value}
                onPress={() => onChange(option.value)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full",
                  fullWidth ? "items-center" : "",
                  fullWidth && distributedWidth == null ? "grow" : "",
                  isIconOnly ? "p-1.5" : "px-4 py-2",
                  isActive ? "bg-card dark:bg-gray-100" : "bg-transparent",
                )}
                style={[
                  isActive ? ACTIVE_SHADOW : undefined,
                  distributedWidth != null ? { width: distributedWidth } : undefined,
                ]}
              >
                {Icon ? (
                  <Icon
                    size={16}
                    color={isActive ? "#1A1714" : "#9CA3AF"}
                  />
                ) : null}
                {option.label ? (
                  <Text
                    numberOfLines={1}
                    className={cn(
                      "text-xs",
                      isActive
                        ? "font-geist-bold text-ink dark:text-dk-page"
                        : "font-geist-semibold text-gray-500 dark:text-dk-muted",
                    )}
                  >
                    {option.label}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

interface SwitchToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  className?: string;
  disabled?: boolean;
}

/** Boolean on/off toggle without text labels — for settings rows. */
export function SwitchToggle({
  value,
  onChange,
  className,
  disabled = false,
}: SwitchToggleProps) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      className={cn(
        "h-[26px] w-[44px] justify-center rounded-full p-0.5 cursor-pointer",
        value
          ? "bg-brand/30 dark:bg-dk-accent/50"
          : "bg-gray-200 dark:bg-dk-select",
        disabled ? "opacity-50" : "",
        className,
      )}
    >
      <View
        className={cn(
          "h-[22px] w-[22px] rounded-full bg-brand dark:bg-dk-text",
          value ? "self-end" : "self-start",
        )}
        style={THUMB_SHADOW}
      />
    </Pressable>
  );
}
