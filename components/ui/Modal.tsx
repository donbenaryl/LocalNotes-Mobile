import {
  Animated,
  Easing,
  Modal as RNModal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  KeyboardAvoidingView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { BottomWrapper } from '@/components/ui/BottomWrapper';
import { ToastViewport } from '@/components/ui/Toast';
import { useModalHostStore } from '@/stores/useModalHostStore';
import { cn } from '@/utils/cn';

/** Drives the enter/exit choreography of `topContent`: 0 = closed, 1 = fully open. */
const TOP_CONTENT_ENTER = { duration: 420, easing: Easing.out(Easing.cubic) };
const TOP_CONTENT_EXIT = { duration: 240, easing: Easing.in(Easing.cubic) };
/** Approximates the iOS keyboard animation so the sheet and keyboard rise as one motion. */
const KEYBOARD_ENTER = { duration: 250, easing: Easing.bezier(0.17, 0.59, 0.4, 0.77) };

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  /** Fires as soon as the modal is presented, when the enter animation starts. */
  onShow?: () => void;
  /** Use keyboard-matched timing for the slide-up, for sheets that focus an input on show. */
  syncEnterWithKeyboard?: boolean;
  children: ReactNode;
  title?: string;
  /** Optional icon rendered before the bottom-sheet title. */
  titleIcon?: ReactNode;
  position?: 'bottom' | 'center' | 'fullscreen';
  footer?: ReactNode;
  withCloseIcon?: boolean;
  /** When false, skip KeyboardAvoidingView and lift via keyboard-height padding + maxHeight clamp. */
  avoidKeyboard?: boolean;
  /** Set false to stop lifting for the keyboard, e.g. while another modal with an input is stacked on top. */
  keyboardAvoidanceEnabled?: boolean;
  /** Content shown above the sheet. As a function, it receives the 0→1 open progress. */
  topContent?: ReactNode | ((progress: Animated.Value) => ReactNode);
  sheetHeightRatio?: number;
  /** Content-sized sheet capped at this fraction of the window (and by the space above the keyboard). */
  sheetMaxHeightRatio?: number;
  /** Merged onto the bottom sheet column (e.g. override default `pb-10`). */
  sheetClassName?: string;
  backdropOpacityValue?: number;
  backdropColor?: string;
}

export function Modal({
  visible,
  onClose,
  onShow,
  syncEnterWithKeyboard = false,
  children,
  title,
  titleIcon,
  position = 'bottom',
  footer,
  withCloseIcon = false,
  avoidKeyboard = true,
  keyboardAvoidanceEnabled = true,
  topContent,
  sheetHeightRatio,
  sheetMaxHeightRatio,
  sheetClassName,
  backdropOpacityValue = 0.5,
  backdropColor = '#1C1917',
}: ModalProps) {
  const isBottom = position === 'bottom';
  const isFullscreen = position === 'fullscreen';
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const translateY = useRef(new Animated.Value(height)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const topProgress = useRef(new Animated.Value(0)).current;
  const wasVisibleRef = useRef(false);

  // Library `height` is 0 when closed and negative when the keyboard is open.
  const { height: keyboardHeightSV } = useReanimatedKeyboardAnimation();
  const keyboardLiftEnabled = useSharedValue(0);

  useEffect(() => {
    keyboardLiftEnabled.value =
      keyboardAvoidanceEnabled && !avoidKeyboard && visible && isBottom ? 1 : 0;
  }, [keyboardAvoidanceEnabled, avoidKeyboard, visible, isBottom, keyboardLiftEnabled]);

  const pushModalHost = useModalHostStore((s) => s.push);
  const popModalHost = useModalHostStore((s) => s.pop);

  useEffect(() => {
    if (!visible) return;
    pushModalHost();
    return () => popModalHost();
  }, [visible, pushModalHost, popModalHost]);

  const slideDown = (onDone?: () => void) => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: height,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(topProgress, {
        toValue: 0,
        ...TOP_CONTENT_EXIT,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDone?.();
    });
  };

  useEffect(() => {
    const wasVisible = wasVisibleRef.current;
    wasVisibleRef.current = visible;

    if (visible && !wasVisible) {
      translateY.stopAnimation();
      backdropOpacity.stopAnimation();
      topProgress.stopAnimation();

      translateY.setValue(height);
      backdropOpacity.setValue(0);
      topProgress.setValue(0);
      Animated.parallel([
        syncEnterWithKeyboard
          ? Animated.timing(translateY, {
              toValue: 0,
              ...KEYBOARD_ENTER,
              useNativeDriver: true,
            })
          : Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 0,
              speed: 20,
            }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(topProgress, {
          toValue: 1,
          ...TOP_CONTENT_ENTER,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    if (!visible && wasVisible) {
      translateY.stopAnimation();
      backdropOpacity.stopAnimation();
      topProgress.stopAnimation();
      translateY.setValue(height);
      backdropOpacity.setValue(0);
      topProgress.setValue(0);
    }
  }, [visible, height, syncEnterWithKeyboard, translateY, backdropOpacity, topProgress]);

  const handleClose = () => {
    slideDown(onClose);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 5,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 80 || gestureState.vy > 0.5) {
          Animated.parallel([
            Animated.timing(translateY, {
              toValue: height,
              duration: 220,
              useNativeDriver: true,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 0,
              duration: 220,
              useNativeDriver: true,
            }),
            Animated.timing(topProgress, {
              toValue: 0,
              ...TOP_CONTENT_EXIT,
              useNativeDriver: true,
            }),
          ]).start(onClose);
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
            speed: 20,
          }).start();
        }
      },
    })
  ).current;

  const configuredSheetMaxHeight =
    isBottom && sheetHeightRatio != null ? height * sheetHeightRatio : undefined;
  const hasFixedSheetHeight = configuredSheetMaxHeight != null;
  const contentSheetMaxHeight =
    isBottom && !hasFixedSheetHeight && sheetMaxHeightRatio != null
      ? height * sheetMaxHeightRatio
      : undefined;
  const sheetCapHeight = configuredSheetMaxHeight ?? contentSheetMaxHeight;
  const useAnimatedKeyboardLift = !avoidKeyboard && isBottom;
  const windowSheetMaxHeight = height - insets.top;

  const keyboardPadStyle = useAnimatedStyle(() => {
    if (keyboardLiftEnabled.value !== 1) {
      return { paddingBottom: 0 };
    }
    return { paddingBottom: -keyboardHeightSV.value };
  });

  const sheetSizeStyle = useAnimatedStyle(() => {
    if (keyboardLiftEnabled.value !== 1) {
      if (configuredSheetMaxHeight != null) {
        return {
          height: configuredSheetMaxHeight,
          maxHeight: configuredSheetMaxHeight,
          overflow: 'hidden' as const,
        };
      }
      if (contentSheetMaxHeight != null) {
        return { maxHeight: contentSheetMaxHeight, overflow: 'hidden' as const };
      }
      return {};
    }

    const keyboardMax = windowSheetMaxHeight + keyboardHeightSV.value;
    const maxH = sheetCapHeight != null ? Math.min(sheetCapHeight, keyboardMax) : keyboardMax;

    return hasFixedSheetHeight
      ? { height: maxH, maxHeight: maxH, overflow: 'hidden' as const }
      : { maxHeight: maxH, overflow: 'hidden' as const };
  });

  const topPreviewStyle = useAnimatedStyle(() => {
    if (keyboardLiftEnabled.value !== 1) {
      const sheetH = configuredSheetMaxHeight ?? windowSheetMaxHeight;
      return { top: 0, bottom: sheetH };
    }

    const padding = -keyboardHeightSV.value;
    const keyboardMax = windowSheetMaxHeight + keyboardHeightSV.value;
    const sheetH =
      configuredSheetMaxHeight != null
        ? Math.min(configuredSheetMaxHeight, keyboardMax)
        : keyboardMax;

    return { top: 0, bottom: sheetH + padding };
  });

  if (isFullscreen) {
    return (
      <RNModal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        presentationStyle="overFullScreen"
        onRequestClose={handleClose}
      >
        <Animated.View
          style={[{ transform: [{ translateY }] }]}
          className="flex-1 bg-ink"
        >
          <View className="flex-1">{children}</View>

          {withCloseIcon ? (
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              className="absolute z-10 h-10 w-10 items-center justify-center rounded-full bg-white/15 cursor-pointer"
              style={{ top: insets.top + 8, right: 16 }}
              hitSlop={8}
            >
              <Text className="text-base leading-none text-white">✕</Text>
            </Pressable>
          ) : null}
        </Animated.View>
        {visible ? (
          <View pointerEvents="box-none" style={styles.toastHost}>
            <ToastViewport embedded />
          </View>
        ) : null}
      </RNModal>
    );
  }

  const sheetContent = isBottom ? (
    <Animated.View style={[styles.sheetSlide, { transform: [{ translateY }] }]}>
      <Reanimated.View
        style={[styles.sheetColumn, sheetSizeStyle]}
        className={cn(
          'bg-card dark:bg-dk-card rounded-t-[35px] border border-transparent dark:border-dk-border/90 px-8',
          footer || hasFixedSheetHeight ? 'pb-0' : 'pb-10',
          sheetClassName,
        )}
      >
        <View
          className="w-full items-center pt-3 pb-3"
          {...panResponder.panHandlers}
        >
          <View className="absolute w-24 h-[5px] rounded-full bg-gray-300 dark:bg-dk-select mt-2" />
        </View>

        {title ? (
          <View className="flex-row items-center justify-between mb-4 pt-2">
            {titleIcon ? <View className="mr-2">{titleIcon}</View> : null}
            <Text className="font-geist-bold text-xl text-gray-900 dark:text-dk-text flex-1 pr-4">
              {title}
            </Text>
            {/* <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              className="w-8 h-8 rounded-full bg-gray-100 dark:bg-dk-elevated items-center justify-center cursor-pointer"
              hitSlop={8}
            >
              <Text className="text-gray-600 dark:text-dk-body text-base leading-none">✕</Text>
            </Pressable> */}
          </View>
        ) : withCloseIcon ? (
          <View className="mb-4 -mt-2 -mr-2 items-end pt-2">
            {/* <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              className="w-8 h-8 rounded-full bg-gray-100 dark:bg-dk-elevated items-center justify-center cursor-pointer"
              hitSlop={8}
            >
              <Text className="text-gray-600 dark:text-dk-body text-base leading-none">✕</Text>
            </Pressable> */}
          </View>
        ) : null}

        <View
          style={
            hasFixedSheetHeight
              ? styles.sheetBodyFill
              : contentSheetMaxHeight != null
                ? styles.sheetBodyShrink
                : styles.sheetBodyWrap
          }
        >
          {children}
          {footer ? (
            <BottomWrapper fadeInsetWithKeyboard className="-mx-8 bg-card dark:bg-dk-page">
              {footer}
            </BottomWrapper>
          ) : null}
        </View>
      </Reanimated.View>
    </Animated.View>
  ) : (
    <View
      className="absolute self-center bg-card dark:bg-dk-page rounded-2xl px-6 py-8 w-11/12"
      style={{ top: '30%' }}
    >
      {title ? (
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-geist-bold text-xl text-gray-900 dark:text-dk-text flex-1 pr-4">
            {title}
          </Text>
          {/* <Pressable
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-dk-elevated items-center justify-center cursor-pointer"
            hitSlop={8}
          >
            <Text className="text-gray-600 dark:text-dk-body text-base leading-none">✕</Text>
          </Pressable> */}
        </View>
      ) : withCloseIcon ? (
        <View className="mb-4 items-end">
          {/* <Pressable
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-dk-elevated items-center justify-center cursor-pointer"
            hitSlop={8}
          >
            <Text className="text-gray-600 dark:text-dk-body text-base leading-none">✕</Text>
          </Pressable> */}
        </View>
      ) : null}
      {children}
    </View>
  );

  const topPreview =
    topContent && isBottom && (useAnimatedKeyboardLift || configuredSheetMaxHeight != null) ? (
      <Reanimated.View
        pointerEvents="none"
        className="absolute left-0 right-0 z-20"
        style={topPreviewStyle}
      >
        {typeof topContent === 'function' ? topContent(topProgress) : topContent}
      </Reanimated.View>
    ) : null;

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
      onShow={onShow}
    >
      <Animated.View
        style={[{ opacity: backdropOpacity }]}
        className="absolute top-0 inset-0 z-0"
        pointerEvents="none"
      >
        <View
          className="absolute top-0 inset-0"
          style={{ backgroundColor: backdropColor, opacity: backdropOpacityValue }}
        />
      </Animated.View>
      <Pressable
        className="absolute top-0 inset-0 z-10"
        onPress={handleClose}
        style={{ backgroundColor: 'transparent' }}
      />

      {topPreview}

      {avoidKeyboard ? (
        Platform.OS === 'android' ? (
          <View
            pointerEvents="box-none"
            style={styles.androidSheetHost}
          >
            {sheetContent}
          </View>
        ) : (
          <KeyboardAvoidingView
            behavior="padding"
            enabled={keyboardAvoidanceEnabled}
            style={{ zIndex: 30, flex: 1, justifyContent: 'flex-end' }}
            pointerEvents="box-none"
          >
            {sheetContent}
          </KeyboardAvoidingView>
        )
      ) : (
        <Reanimated.View
          className="z-30 flex-1 justify-end"
          pointerEvents="box-none"
          style={keyboardPadStyle}
        >
          {sheetContent}
        </Reanimated.View>
      )}
      {visible ? (
        <View pointerEvents="box-none" style={styles.toastHost}>
          <ToastViewport embedded />
        </View>
      ) : null}
    </RNModal>
  );
}

const styles = StyleSheet.create({
  sheetSlide: {
    width: '100%',
  },
  sheetColumn: {
    flexDirection: 'column',
    width: '100%',
  },
  sheetBodyFill: {
    position: 'relative',
    flex: 1,
    minHeight: 0,
  },
  sheetBodyWrap: {
    position: 'relative',
  },
  sheetBodyShrink: {
    position: 'relative',
    flexShrink: 1,
    minHeight: 0,
  },
  androidSheetHost: {
    zIndex: 30,
    flex: 1,
    justifyContent: 'flex-end',
  },
  toastHost: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
});
