import { Text, View } from 'react-native';
import { getMatchPercentColor } from '@/utils/matchScore';
import { getMatchLabel } from '@/utils/smartPick';

interface SmartPickMatchPillProps {
  percent: number | null;
  /** Compact mode drops the label text, showing just the percentage (used on backup rows). */
  compact?: boolean;
  /** Solid backing so the pill stays legible when overlaid on a photo. */
  onImage?: boolean;
}

export function SmartPickMatchPill({ percent, compact, onImage }: SmartPickMatchPillProps) {
  if (percent == null) return null;

  const color = getMatchPercentColor(percent);

  return (
    <View
      className={`rounded-full px-2.5 py-1 ${onImage ? 'border border-gray-200 bg-white dark:border-dk-line dark:bg-dk-card' : ''}`}
      style={onImage ? undefined : { backgroundColor: `${color}1A` }}
    >
      <Text className="font-geist-bold text-[11px]" style={{ color }}>
        {Math.round(percent)}%{compact ? '' : ` ${getMatchLabel(percent)}`}
      </Text>
    </View>
  );
}
