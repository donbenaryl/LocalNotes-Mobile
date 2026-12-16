import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import type { BusinessHomeStatKey } from '@/utils/businessHomeStatSheet';

export interface BusinessHomeStatsGridItem {
  key: BusinessHomeStatKey;
  value: string;
  label: string;
  change: number;
}

interface BusinessHomeStatsGridProps {
  items: BusinessHomeStatsGridItem[];
  onPress: (key: BusinessHomeStatKey) => void;
  className?: string;
}

function formatChange(change: number): string {
  const sign = change > 0 ? '+' : '';
  return `${sign}${change}%`;
}

export function BusinessHomeStatsGrid({
  items,
  onPress,
  className,
}: BusinessHomeStatsGridProps) {
  return (
    <View className={cn('flex-row flex-wrap gap-2.5', className)}>
      {items.map((item) => {
        const isPositive = item.change > 0;

        return (
          <Pressable
            key={item.key}
            onPress={() => onPress(item.key)}
            accessibilityRole="button"
            accessibilityLabel={`${item.label}, ${item.value}`}
            className="min-w-0 flex-grow basis-[47%] rounded-2xl border border-gray-200 bg-card px-4 py-3.5 dark:border-dk-line dark:bg-dk-card"
          >
            <Text className="font-geist-extrabold text-2xl text-ink dark:text-dk-text">
              {item.value}
            </Text>
            <Text className="mt-0.5 font-geist-semibold text-sm text-gray-500 dark:text-dk-muted">
              {item.label}
            </Text>
            <Badge
              label={formatChange(item.change)}
              variant={isPositive ? 'success' : 'secondary'}
              className="mt-2.5"
            />
          </Pressable>
        );
      })}
    </View>
  );
}
