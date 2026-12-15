import { Image, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'nativewind';
import { Bookmark, ImageOff, Send } from 'lucide-react-native';
import { ShareToUsersSheet } from '@/components/ui/ShareToUsersSheet';
import { useSmartPickResultActions } from '@/hooks/useSmartPickResultActions';
import { resolveImageUrl } from '@/utils/httpHelpers';
import { resolveMatchPercent } from '@/utils/smartPick';
import type { ConversationResult } from '@/http/smart-pick-api/types';
import { SmartPickMatchPill } from './SmartPickMatchPill';

interface SmartPickBackupCardProps {
  result: ConversationResult;
  onPress: () => void;
}

export function SmartPickBackupCard({
  result,
  onPress,
}: SmartPickBackupCardProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const { handleSaveToList, handleShare, shareOpen, closeShare, shareTarget, shareInfo } =
    useSmartPickResultActions(result);
  const pick = result.pick;
  const name = pick?.business?.name ?? pick?.unverified_business?.name ?? 'Unnamed place';
  const category = pick?.business?.business_type;
  const city = pick?.location?.city;
  const photoUrl = resolveImageUrl(pick?.images[0]?.url);
  const reasonText = result.description || pick?.description;
  const iconColor = colorScheme === 'dark' ? '#FFF' : '#1A1714';

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-card dark:border-dk-line dark:bg-dk-card">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={name}
        className="cursor-pointer flex-row items-center gap-3 p-2.5"
      >
        <View className="h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-soft dark:bg-dk-card">
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} className="h-full w-full" resizeMode="cover" />
          ) : (
            <ImageOff size={18} color="#D1D5DB" />
          )}
        </View>

        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text" numberOfLines={1}>
            {name}
          </Text>
          {category || city ? (
            <Text className="font-geist text-[11px] text-gray-400 dark:text-dk-faint" numberOfLines={1}>
              {[category, city].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
          {reasonText ? (
            <Text
              className="font-fraunces text-[11px] italic text-gray-500 dark:text-dk-muted"
              numberOfLines={1}
            >
              &quot;{reasonText}&quot;
            </Text>
          ) : null}
        </View>

        <View className="items-end justify-between gap-1.5 self-stretch">
          <SmartPickMatchPill percent={resolveMatchPercent(result)} compact />
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={handleSaveToList}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('smartPick.saveToList')}
              className="cursor-pointer"
            >
              <Bookmark size={18} color={iconColor} />
            </Pressable>
            <Pressable
              onPress={handleShare}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('smartPick.sharePick')}
              className="cursor-pointer"
            >
              <Send size={18} color={iconColor} />
            </Pressable>
          </View>
        </View>
      </Pressable>

      <ShareToUsersSheet
        visible={shareOpen}
        onClose={closeShare}
        target={shareTarget}
        shareInfo={shareInfo}
      />
    </View>
  );
}
