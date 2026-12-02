import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, type AccessibilityState } from 'react-native';
import { useColorScheme } from 'nativewind';
import Svg, { Line } from 'react-native-svg';
import { cn } from '@/utils/cn';

const INK = '#1A1714';
const DK_TEXT = '#F7F3EC';
const DK_ACCENT = '#E07A52';

function underlineColor(isDark: boolean, active: boolean): string {
  if (active) {
    return isDark ? DK_ACCENT : INK;
  }
  return isDark ? 'rgba(247, 243, 236, 0.5)' : 'rgba(26, 23, 20, 0.5)';
}

export interface ClickableTextProps {
  children: ReactNode;
  onPress: () => void;
  /** Highlights the text when the control is expanded / selected. */
  active?: boolean;
  disabled?: boolean;
  className?: string;
  textClassName?: string;
  trailing?: ReactNode;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
}

export function ClickableText({
  children,
  onPress,
  active = false,
  disabled = false,
  className,
  textClassName,
  trailing,
  accessibilityLabel,
  accessibilityState,
}: ClickableTextProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [underlineWidth, setUnderlineWidth] = useState(0);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (typeof children === 'string' ? children : undefined)
      }
      accessibilityState={{ ...accessibilityState, disabled, selected: active }}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      className={cn(
        'flex-row items-center gap-0.5 self-start cursor-pointer active:opacity-70',
        disabled && 'opacity-50',
        className,
      )}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <View className="self-start">
          <Text
            onLayout={(event) => {
              const nextWidth = Math.round(event.nativeEvent.layout.width);
              setUnderlineWidth((prev) => (prev === nextWidth ? prev : nextWidth));
            }}
            className={cn(
              'font-geist-semibold',
              active
                ? 'text-brand dark:text-dk-accent'
                : 'text-ink dark:text-dk-text',
              textClassName,
            )}
          >
            {children}
          </Text>
          {underlineWidth > 0 ? (
            <Svg
              pointerEvents="none"
              width={underlineWidth}
              height={2}
              style={{ position: 'absolute', left: 0, bottom: 0 }}
            >
              <Line
                x1={0}
                y1={1}
                x2={underlineWidth}
                y2={1}
                stroke={underlineColor(isDark, active)}
                strokeWidth={1}
                strokeDasharray="3 2"
                strokeLinecap="butt"
              />
            </Svg>
          ) : null}
        </View>
      ) : (
        children
      )}
      {trailing}
    </Pressable>
  );
}
