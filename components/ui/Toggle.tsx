import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { cn } from "@/utils/cn";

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

  return (
    <View
      className={cn(
        "flex-row gap-0.5 rounded-full bg-soft p-1 dark:bg-dk-card",
        fullWidth ? "w-full" : "",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        const Icon = option.icon;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className={cn(
              "cursor-pointer rounded-full",
              fullWidth && !isIconOnly ? "flex-1 items-center" : "",
              isIconOnly ? "p-1.5" : "px-4 py-2",
              isActive ? "bg-card dark:bg-gray-100" : "bg-transparent",
            )}
            style={isActive ? ACTIVE_SHADOW : undefined}
          >
            {Icon ? (
              <Icon
                size={16}
                color={isActive ? "#1A1714" : "#9CA3AF"}
              />
            ) : null}
            {option.label ? (
              <Text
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
