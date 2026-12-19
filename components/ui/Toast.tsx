import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useColorScheme } from 'nativewind';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ChevronRight,
  X,
  XCircle,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useModalHostStore } from '../../stores/useModalHostStore';
import { useFabMenuStore } from '../../stores/useFabMenuStore';
import { getToastBottomOffset } from '../../utils/toastPosition';
import {
  getToastIconColor,
  getToastNeutralIconColor,
  getToastSurfaceColors,
} from '../../utils/toastVariantColors';
import {
  useToastStore,
  type ShowToastInput,
  type ToastAction,
  type ToastData,
  type ToastType,
} from '../../stores/useToastStore';

interface ToastOptions {
  title?: string;
  duration?: number;
  action?: ToastAction;
}

const variantIcons: Record<ToastType, LucideIcon> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warn: AlertTriangle,
};

/** Toasts enter from and exit toward the bottom edge. */
const HIDDEN_OFFSET = 24;

interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [translateY] = useState(() => new Animated.Value(HIDDEN_OFFSET));
  const [opacity] = useState(() => new Animated.Value(0));
  const [panY] = useState(() => new Animated.Value(0));
  const [panX] = useState(() => new Animated.Value(0));
  const isDismissing = useRef(false);
  const reduceMotion = useRef(false);

  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === 'light' ? 'light' : 'dark';
  const Icon = variantIcons[toast.type];
  const iconColor = getToastIconColor(toast.type, scheme);
  const neutralColor = getToastNeutralIconColor(scheme);
  const surface = getToastSurfaceColors(scheme);
  const hasTitle = Boolean(toast.title);
  const hasMessage = Boolean(toast.message);
  const accessibilityLabel =
    hasTitle && hasMessage
      ? `${toast.title}. ${toast.message}`
      : toast.title || toast.message;

  const runExit = useCallback(
    (onComplete?: () => void) => {
      if (isDismissing.current) return;
      isDismissing.current = true;

      if (reduceMotion.current) {
        onComplete?.();
        return;
      }

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: HIDDEN_OFFSET,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => onComplete?.());
    },
    [opacity, translateY],
  );

  const handleDismiss = useCallback(() => {
    runExit(() => onDismiss(toast.id));
  }, [onDismiss, runExit, toast.id]);

  const handleAction = useCallback(() => {
    const action = toast.action;
    handleDismiss();
    action?.onPress();
  }, [handleDismiss, toast.action]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const isReduced = await AccessibilityInfo.isReduceMotionEnabled();
      if (!mounted) return;

      reduceMotion.current = isReduced;

      if (isReduced) {
        translateY.setValue(0);
        opacity.setValue(1);
      } else {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 4,
            speed: 18,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
        ]).start();
      }

      AccessibilityInfo.announceForAccessibility(accessibilityLabel);
    }

    init();

    const timer = setTimeout(handleDismiss, toast.duration);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [
    accessibilityLabel,
    handleDismiss,
    opacity,
    toast.duration,
    translateY,
  ]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dy) > 6 || Math.abs(gesture.dx) > 6,
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) panY.setValue(gesture.dy);
          panX.setValue(gesture.dx);
        },
        onPanResponderRelease: (_, gesture) => {
          const shouldDismiss =
            gesture.dy > 40 ||
            gesture.vy > 0.5 ||
            Math.abs(gesture.dx) > 80 ||
            Math.abs(gesture.vx) > 0.5;

          if (shouldDismiss) {
            // Already swiped away by hand, so skip the exit animation.
            onDismiss(toast.id);
            return;
          }

          Animated.parallel([
            Animated.spring(panY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 0,
              speed: 20,
            }),
            Animated.spring(panX, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 0,
              speed: 20,
            }),
          ]).start();
        },
      }),
    [onDismiss, toast.id, panX, panY],
  );

  return (
    <Animated.View
      style={{
        opacity,
        transform: [
          { translateY: Animated.add(translateY, panY) },
          { translateX: panX },
        ],
      }}
      className="mb-1.5 items-center"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={accessibilityLabel}
      {...panResponder.panHandlers}
    >
      <View
        className="max-w-full flex-row items-center gap-2 rounded-full px-4 py-2.5 shadow-sm"
        style={{ backgroundColor: surface.background }}
      >
        <Icon size={18} color={iconColor} strokeWidth={2.25} />

        <Text
          numberOfLines={2}
          className="shrink font-geist text-sm leading-5"
          style={{ color: surface.text }}
        >
          {hasTitle ? (
            <Text className="font-geist-semibold">{toast.title}</Text>
          ) : null}
          {hasTitle && hasMessage ? (
            <Text style={{ color: neutralColor }}>{'  \u00B7  '}</Text>
          ) : null}
          {hasMessage ? (
            <Text className={hasTitle ? 'font-geist' : 'font-geist-semibold'}>
              {toast.message}
            </Text>
          ) : null}
        </Text>

        {toast.action ? (
          <Pressable
            onPress={handleAction}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={toast.action.accessibilityLabel ?? toast.action.label}
            className="cursor-pointer flex-row items-center gap-0.5"
          >
            <Text
              className="font-geist-semibold text-sm"
              style={{ color: surface.text }}
            >
              {toast.action.label}
            </Text>
            <ChevronRight size={16} color={neutralColor} strokeWidth={2.5} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleDismiss}
            hitSlop={14}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
            className="cursor-pointer"
          >
            <X size={16} color={neutralColor} strokeWidth={2.5} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

interface ToastViewportProps {
  /** When true, host lives inside a shared Modal RNModal window. */
  embedded?: boolean;
}

export function ToastViewport({ embedded = false }: ToastViewportProps) {
  const insets = useSafeAreaInsets();
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);
  const modalDepth = useModalHostStore((state) => state.depth);
  const footerVisible = useFabMenuStore((state) => state.footerVisible);
  const menuOpen = useFabMenuStore((state) => state.menuOpen);
  const menuHeight = useFabMenuStore((state) => state.menuHeight);

  // Root host sits under native Modal; suppress it while a Modal is open so
  // the embedded host (same window as the sheet) is the only visible one.
  if (!embedded && modalDepth > 0) {
    return null;
  }

  const bottom = getToastBottomOffset({
    insetBottom: insets.bottom,
    footerVisible,
    menuOpen,
    menuHeight,
    embedded,
  });

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 z-50 justify-end px-4"
      style={{ bottom }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
      ))}
    </View>
  );
}

function showToast(type: ToastType, message: string, options?: ToastOptions) {
  return useToastStore.getState().show({
    type,
    message,
    title: options?.title,
    duration: options?.duration,
    action: options?.action,
  });
}

export const toast = {
  show: (input: ShowToastInput) => useToastStore.getState().show(input),
  success: (message: string, options?: ToastOptions) =>
    showToast('success', message, options),
  error: (message: string, options?: ToastOptions) =>
    showToast('error', message, options),
  info: (message: string, options?: ToastOptions) =>
    showToast('info', message, options),
  warn: (message: string, options?: ToastOptions) =>
    showToast('warn', message, options),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
  clear: () => useToastStore.getState().clear(),
};

export function useToast() {
  return toast;
}
