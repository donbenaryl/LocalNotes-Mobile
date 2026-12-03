import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { requireOptionalNativeModule, useEventListener } from 'expo';
import type { EventEmitter } from 'expo-modules-core/types';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useLocaleStore } from '@/stores/useLocaleStore';
import { useToastStore } from '@/stores/useToastStore';
import { appendTranscript, normalizeVolume, toSpeechLocale } from '@/utils/speechText';

interface UseSpeechToTextOptions {
  /** Current field text, read when dictation starts so speech is appended to it. */
  getValue: () => string;
  onChange: (next: string) => void;
}

export interface SpeechToText {
  isListening: boolean;
  /** 0..1 input level for animations (updates on the UI thread via a shared value). */
  volume: SharedValue<number>;
  toggle: () => void;
  stop: () => void;
}

type SpeechResultEvent = {
  isFinal: boolean;
  results: Array<{ transcript?: string }>;
};

type SpeechErrorEvent = {
  error: string;
};

type SpeechEvents = {
  start: () => void;
  end: () => void;
  volumechange: (event: { value: number }) => void;
  result: (event: SpeechResultEvent) => void;
  error: (event: SpeechErrorEvent) => void;
};

/** Subset of the native module used by this hook. */
type SpeechNativeModule = EventEmitter<SpeechEvents> & {
  abort: () => void;
  stop: () => void;
  start: (options: {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    addsPunctuation: boolean;
    volumeChangeEventOptions: { enabled: boolean; intervalMillis: number };
  }) => void;
  requestPermissionsAsync: () => Promise<{ granted: boolean; canAskAgain: boolean }>;
};

/**
 * Soft-load the native module. Importing `expo-speech-recognition`'s JS entry calls
 * hard `requireNativeModule` and crashes any JS context that does not embed the
 * native module (stale binary, Expo Go, etc.) — including every TextInput screen.
 */
const nativeSpeech = requireOptionalNativeModule<SpeechNativeModule>('ExpoSpeechRecognition');

const speechEvents: EventEmitter<SpeechEvents> =
  nativeSpeech ??
  ({
    addListener: () => ({ remove: () => {} }),
  } as EventEmitter<SpeechEvents>);

/** Dictation into a text field: interim results stream in, final results are committed. */
export function useSpeechToText({ getValue, onChange }: UseSpeechToTextOptions): SpeechToText {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const showToast = useToastStore((s) => s.show);
  const [isListening, setIsListening] = useState(false);
  const volume = useSharedValue(0);
  /** Text already committed before / during this dictation session. */
  const baseRef = useRef('');

  useEventListener(speechEvents, 'start', () => setIsListening(true));
  useEventListener(speechEvents, 'end', () => {
    setIsListening(false);
    volume.value = 0;
  });
  useEventListener(speechEvents, 'volumechange', (event) => {
    volume.value = normalizeVolume(event.value);
  });
  useEventListener(speechEvents, 'result', (event) => {
    const transcript = event.results[0]?.transcript ?? '';
    const next = appendTranscript(baseRef.current, transcript);
    if (event.isFinal) baseRef.current = next;
    onChange(next);
  });
  useEventListener(speechEvents, 'error', (event) => {
    setIsListening(false);
    volume.value = 0;
    // "no-speech" / "aborted" are normal ways for a session to end, not failures.
    if (event.error === 'no-speech' || event.error === 'aborted') return;
    if (event.error === 'not-allowed') {
      showToast({
        type: 'error',
        message: t('common.ai.voice.permissionDenied'),
        duration: 5000,
      });
      return;
    }
    showToast({ type: 'error', message: t('common.ai.voice.failed') });
  });

  // Never leave the microphone open after the field unmounts.
  useEffect(() => () => nativeSpeech?.abort(), []);

  const start = useCallback(async () => {
    if (!nativeSpeech) {
      showToast({ type: 'error', message: t('common.ai.voice.failed') });
      return;
    }
    const permission = await nativeSpeech.requestPermissionsAsync();
    if (!permission.granted) {
      showToast({
        type: 'error',
        message: t('common.ai.voice.permissionDenied'),
        duration: 5000,
      });
      if (!permission.canAskAgain) void Linking.openSettings();
      return;
    }
    baseRef.current = getValue();
    nativeSpeech.start({
      lang: toSpeechLocale(locale),
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
    });
  }, [getValue, locale, showToast, t]);

  const stop = useCallback(() => nativeSpeech?.stop(), []);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else void start();
  }, [isListening, start, stop]);

  return { isListening, volume, toggle, stop };
}
