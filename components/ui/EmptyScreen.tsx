import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Folder } from 'lucide-react-native';
import { cn } from '@/utils/cn';
import { useColorScheme } from 'nativewind';
import { LNText } from './LNText';

interface EmptyScreenProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  className?: string;
}

export function EmptyScreen({
  title,
  description,
  icon,
  className,
}: EmptyScreenProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className={cn('items-center py-8', className)}>
      {icon ??
        <View className="mb-4 h-[72px] w-[72px] items-center justify-center rounded-2xl bg-soft dark:bg-dk-card">
          <Folder size={32} color={isDark ? "#F7F3EC" : "#1A1714"} strokeWidth={1.75} />
        </View>}
      <LNText className="mb-2 text-center font-geist-bold text-2xl text-ink dark:text-dk-body">
        {title}
      </LNText>
      {description ? (
        <LNText className="mb-8 text-center font-geist text-base leading-6 text-gray-500 dark:text-dk-body">
          {description}
        </LNText>
      ) : null}
    </View>
  );
}
