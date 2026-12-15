import { Image, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bookmark, Navigation, Send } from 'lucide-react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { ShareToUsersSheet } from '@/components/ui/ShareToUsersSheet';
import { useToastStore } from '@/stores/useToastStore';
import { resolveImageUrl } from '@/utils/httpHelpers';
import { getPersonalityGradientColors } from '@/utils/personalityRing';
import { resolveMatchPercent } from '@/utils/smartPick';
import { resolveUserLabels } from '@/utils/userDisplayName';
import type { ConversationResult } from '@/http/smart-pick-api/types';
import { SmartPickMatchPill } from './SmartPickMatchPill';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { MapAppPicker, useMapAppPicker } from '@/components/ui/MapAppPicker';
import { useColorScheme } from 'nativewind';
import { useSmartPickResultActions } from '@/hooks/useSmartPickResultActions';

interface SmartPickHeroProps {
  result: ConversationResult;
  isStretch: boolean;
  /** Defaults to "Your pick" for the top result; pass a custom label for an expanded backup. */
  eyebrow?: string;
  /** Opens the pick detail sheet; the photo and title block become pressable. */
  onPress?: () => void;
}

export function SmartPickHero({ result, isStretch, eyebrow, onPress }: SmartPickHeroProps) {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);
  const pick = result.pick;

  const name = pick?.business?.name ?? pick?.unverified_business?.name ?? 'Unnamed place';
  const category = pick?.business?.business_type;
  const city = pick?.location?.city;
  const photoUrl = resolveImageUrl(pick?.images[0]?.url);
  const reasonText = result.description || pick?.description;
  const reasonEyebrow = t(isStretch ? 'smartPick.whyThisStretches' : 'smartPick.whyThisMatch');
  const accentTextClass = isStretch ? 'text-connector' : 'text-brand-dark dark:text-dk-text';
  const reasonBoxClass = isStretch ? 'bg-connector-tint dark:bg-connector-tint/5' : 'bg-cream dark:bg-dk-page';
  const { colorScheme } = useColorScheme();
  const directionsIconColor = colorScheme === 'dark' ? '#1A1714' : '#FFFFFF';
  const matchPercent = resolveMatchPercent(result);
  const { handleSaveToList, handleShare, shareOpen, closeShare, shareTarget, shareInfo } =
    useSmartPickResultActions(result);

  const { destination, pickerVisible, openPicker, closePicker } = useMapAppPicker();

  const handleTakeMeThere = () => {
    if (!pick?.location) {
      showToast({ type: 'info', message: t('smartPick.noDirections') });
      return;
    }
    openPicker({
      latitude: pick.location.latitude,
      longitude: pick.location.longitude,
      label: name,
    });
  };

  return (
    <>
    <View className="overflow-hidden rounded-[20px] border border-gray-200 bg-card dark:border-dk-line dark:bg-dk-card">
      {photoUrl ? (
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole="button"
          accessibilityLabel={name}
          className="relative h-[180px] w-full cursor-pointer bg-soft dark:bg-dk-card"
        >
          <Image source={{ uri: photoUrl }} className="h-full w-full" resizeMode="cover" />
          <View className="absolute right-3 top-3">
            <SmartPickMatchPill percent={matchPercent} onImage />
          </View>
        </Pressable>
      ) : null}

      <View className="gap-3 px-4 pb-4 pt-4">
        <View className="flex-row items-center justify-between gap-2">
          <Text className={`font-geist-bold text-[9.5px] uppercase tracking-[0.16em] ${accentTextClass}`}>
            {eyebrow ?? t('smartPick.yourPick')}
          </Text>
          {!photoUrl ? (
            <SmartPickMatchPill percent={matchPercent} />
          ) : null}
        </View>

        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole="button"
          className="cursor-pointer gap-1"
        >
          <Text className="font-geist-semibold text-2xl text-ink dark:text-dk-text">{name}</Text>
          {category || city ? (
            <Text className="font-geist text-[12.5px] text-gray-400 dark:text-dk-faint">
              {[category, city].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
        </Pressable>

        {reasonText ? (
          <View className={`rounded-xl px-3.5 py-3 ${reasonBoxClass}`}>
            <Text className={`mb-1 font-geist-bold text-[9.5px] uppercase tracking-[0.14em] ${accentTextClass}`}>
              {reasonEyebrow}
            </Text>
            <Text className="font-fraunces text-[13.5px] italic leading-[1.5] text-ink dark:text-dk-text">
              {reasonText}
            </Text>
          </View>
        ) : null}

        {pick?.tags && pick.tags.length > 0 ? (
          <View className="flex-row flex-wrap gap-1.5">
            {pick.tags.map((tag) => (
              <Badge key={tag.id} label={tag.name} variant="secondary" />
            ))}
          </View>
        ) : null}

        {pick?.user ? (
          <View className="flex-row items-center gap-3 py-1">
            <Avatar
              name={resolveUserLabels(pick.user).primary}
              src={pick.user.profile_image_url ?? undefined}
              size="md"
              userId={pick.user.id}
              viewOrigin="smart_pick"
              gradientColors={getPersonalityGradientColors(
                pick.user.personality_color as Record<string, number> | null,
              )}
            />
            <Text className="font-geist text-[13px] text-gray-500 dark:text-dk-muted">
              {t('smartPick.curatedBy', {
                name: resolveUserLabels(pick.user).primary,
              })}
            </Text>
          </View>
        ) : null}

        <View className="flex-row gap-2 pt-1">
          <LocalNotesButton
            label={t('profile.picks.directions')}
            onPress={handleTakeMeThere}
            variant="brand"
            size="sm"
            leftIcon={<Navigation size={15} color={directionsIconColor} />}
            className="flex-1"
            isWidthFull={false}
          />
          <LocalNotesButton
            label=""
            onPress={handleSaveToList}
            variant="light"
            size="sm"
            leftIcon={
              <Bookmark
                size={17}
                color={colorScheme === 'dark' ? '#FFF' : '#1A1714'}
              />
            }
            isWidthFull={false}
          />
          <LocalNotesButton
            label=""
            onPress={handleShare}
            variant="light"
            size="sm"
            leftIcon={
              <Send
                size={17}
                color={colorScheme === 'dark' ? '#FFF' : '#1A1714'}
              />
            }
            isWidthFull={false}
          />
        </View>
      </View>

      <ShareToUsersSheet
        visible={shareOpen}
        onClose={closeShare}
        target={shareTarget}
        shareInfo={shareInfo}
      />
    </View>
    <MapAppPicker
      visible={pickerVisible}
      onClose={closePicker}
      destination={destination}
    />
    </>
  );
}
