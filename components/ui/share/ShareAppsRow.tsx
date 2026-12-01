import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

export interface ShareAppItem {
  key: string;
  label: string;
  backgroundColor: string;
  icon: ReactNode;
  onPress: () => void;
}

interface ShareAppsRowProps {
  apps: ShareAppItem[];
  disabled?: boolean;
}

const ITEM_WIDTH_CLASS = 'w-[72px]';
const SHEET_GUTTER = 32;

export function ShareAppsRow({ apps, disabled }: ShareAppsRowProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-8"
      contentContainerStyle={{ paddingHorizontal: SHEET_GUTTER, gap: 8 }}
    >
      {apps.map((app) => (
        <Pressable
          key={app.key}
          onPress={app.onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={app.label}
          className={`${ITEM_WIDTH_CLASS} cursor-pointer items-center gap-1.5`}
        >
          <View
            className="h-14 w-14 items-center justify-center rounded-full"
            style={{ backgroundColor: app.backgroundColor }}
          >
            {app.icon}
          </View>
          <Text
            numberOfLines={2}
            className="text-center font-geist text-xs text-ink dark:text-dk-text"
          >
            {app.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
