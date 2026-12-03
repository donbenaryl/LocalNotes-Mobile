import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Mic, Square } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';
import type { SpeechToText } from '@/hooks/useSpeechToText';

const BAR_COUNT = 5;
const BUTTON_SIZE = 32;
/** Rings expand to this multiple of the button; the layout slot reserves room so they are never clipped. */
const RING_MAX_SCALE = 1.6;
const SLOT_SIZE = Math.ceil(BUTTON_SIZE * RING_MAX_SCALE);
const PULSE_MS = 1400;
const WAVE_MS = 900;

interface VoiceInputButtonProps {
  speech: SpeechToText;
  disabled?: boolean;
  className?: string;
}

/** One expanding ring behind the mic; two of them offset in time read as a soft pulse. */
function PulseRing({ progress, delay }: { progress: SharedValue<number>; delay: number }) {
  const style = useAnimatedStyle(() => {
    const p = (progress.value + delay) % 1;
    return {
      opacity: interpolate(p, [0, 1], [0.35, 0]),
      transform: [{ scale: interpolate(p, [0, 1], [1, RING_MAX_SCALE]) }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2 },
        style,
      ]}
      className="bg-brand dark:bg-dk-text"
    />
  );
}

/** Waveform bar: idles with a travelling sine wave and swells with the live input volume. */
function WaveBar({
  index,
  phase,
  volume,
}: {
  index: number;
  phase: SharedValue<number>;
  volume: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (phase.value + index / BAR_COUNT));
    const height = 4 + (4 + volume.value * 14) * wave;
    return { height };
  });
  return <Animated.View style={[{ width: 3, borderRadius: 2 }, style]} className="bg-brand dark:bg-dk-text" />;
}

/**
 * Mic toggle for dictation. Idle: a round mic button. Listening: the mic pulses with expanding
 * rings and a live waveform plus a "Listening" label appear; tapping stops dictation.
 */
export function VoiceInputButton({ speech, disabled, className }: VoiceInputButtonProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const activeIconColor = colorScheme === 'dark' ? '#1A1714' : '#FFFFFF';
  const { isListening, volume, toggle } = speech;
  const pulse = useSharedValue(0);
  const phase = useSharedValue(0);

  useEffect(() => {
    if (isListening) {
      pulse.value = 0;
      phase.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: PULSE_MS, easing: Easing.linear }), -1);
      phase.value = withRepeat(withTiming(1, { duration: WAVE_MS, easing: Easing.linear }), -1);
    } else {
      cancelAnimation(pulse);
      cancelAnimation(phase);
      pulse.value = 0;
      phase.value = 0;
    }
    return () => {
      cancelAnimation(pulse);
      cancelAnimation(phase);
    };
  }, [isListening, phase, pulse]);

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={isListening ? t('common.ai.voice.stop') : t('common.ai.voice.start')}
      accessibilityState={{ selected: isListening, disabled }}
      className={cn('flex-row items-center gap-2 cursor-pointer', disabled && 'opacity-40', className)}
    >
      {isListening ? (
        <View className="flex-row items-center gap-2">
          <View className="h-5 flex-row items-center gap-[3px]">
            {Array.from({ length: BAR_COUNT }, (_, index) => (
              <WaveBar key={index} index={index} phase={phase} volume={volume} />
            ))}
          </View>
          <Text className="font-geist-medium text-xs text-brand dark:text-dk-text">
            {t('common.ai.voice.listening')}
          </Text>
        </View>
      ) : null}
      <View
        className="items-center justify-center"
        style={{ width: SLOT_SIZE, height: SLOT_SIZE }}
      >
        {isListening ? (
          <>
            <PulseRing progress={pulse} delay={0} />
            <PulseRing progress={pulse} delay={0.5} />
          </>
        ) : null}
        <View
          className={cn(
            'items-center justify-center rounded-full',
            isListening ? 'bg-brand dark:bg-dk-text' : 'bg-gray-100 dark:bg-dk-elevated',
          )}
          style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}
        >
          {isListening ? (
            <Square size={12} color={activeIconColor} fill={activeIconColor} />
          ) : (
            <Mic size={16} color="#6B7280" />
          )}
        </View>
      </View>
    </Pressable>
  );
}
