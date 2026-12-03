import { useRef } from 'react';
import { VoiceInputButton } from '@/components/ui/VoiceInputButton';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { clampToMaxLength } from '@/utils/aiTextAssist';

interface VoiceDictationProps {
  value: string;
  maxLength?: number;
  onChangeText?: (text: string) => void;
}

/** Mic control for a text field; kept in its own module so TextInput can lazy-load it. */
export function VoiceDictation({ value, maxLength, onChangeText }: VoiceDictationProps) {
  const valueRef = useRef(value);
  valueRef.current = value;
  const speech = useSpeechToText({
    getValue: () => valueRef.current,
    onChange: (next) => onChangeText?.(clampToMaxLength(next, maxLength)),
  });
  return <VoiceInputButton speech={speech} />;
}
