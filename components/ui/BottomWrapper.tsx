import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '@/utils/cn';
import { footerBottomPadding } from '@/utils/modalFooter';

interface BottomWrapperProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * Fade the home-indicator padding out as the keyboard rises. Use when the bar
   * sits directly on top of the keyboard (sheet footers, keyboard-sticky bars).
   */
  fadeInsetWithKeyboard?: boolean;
}

export function BottomWrapper({
  children,
  className,
  style,
  fadeInsetWithKeyboard = false,
}: BottomWrapperProps) {
  const insets = useSafeAreaInsets();
  const { progress } = useReanimatedKeyboardAnimation();
  const keyboardPadStyle = useAnimatedStyle(() => ({
    paddingBottom: footerBottomPadding(insets.bottom, progress.value),
  }));

  return (
    <View
      className={cn(
        'border-t border-gray-100 bg-page px-6 py-3 dark:border-dk-line dark:bg-dk-page absolute left-0 right-0',
        className,
      )}
      style={[
        { bottom: 0, paddingBottom: fadeInsetWithKeyboard ? 0 : insets.bottom + 8 },
        style,
      ]}
    >
      {fadeInsetWithKeyboard ? (
        <Reanimated.View style={keyboardPadStyle}>{children}</Reanimated.View>
      ) : (
        children
      )}
    </View>
  );
}
