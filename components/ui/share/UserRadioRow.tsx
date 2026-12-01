import { Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import type { searchUserDAO } from '@/http/account-api/types';
import { cn } from '@/utils/cn';
import { resolveUserLabels } from '@/utils/userDisplayName';

interface UserRadioRowProps {
  user: searchUserDAO;
  selected: boolean;
  onToggle: () => void;
}

export function UserRadioRow({ user, selected, onToggle }: UserRadioRowProps) {
  const label = resolveUserLabels(user).primary;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      className="cursor-pointer flex-row items-center gap-3 py-2"
    >
      <Avatar name={label} src={user.profile_image_url ?? undefined} size="md" />
      <Text
        numberOfLines={1}
        className="flex-1 font-geist-medium text-base text-ink dark:text-dk-text"
      >
        {label}
      </Text>
      <View
        className={cn(
          'h-6 w-6 items-center justify-center rounded-full border-2',
          selected
            ? 'border-brand dark:border-dk-text'
            : 'border-gray-300 dark:border-dk-border',
        )}
      >
        {selected ? (
          <View className="h-3 w-3 rounded-full bg-brand dark:bg-dk-text" />
        ) : null}
      </View>
    </Pressable>
  );
}
