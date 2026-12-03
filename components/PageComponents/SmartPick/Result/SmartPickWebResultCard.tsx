import { Image, Linking, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react-native';
import { useListFormStore } from '@/stores/useListFormStore';
import { useToastStore } from '@/stores/useToastStore';
import { mapWebResultToPickDraft } from '@/utils/listPickMappers';
import { resolveImageUrl } from '@/utils/httpHelpers';
import type { WebResult } from '@/http/smart-pick-api/types';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { extractCityFromAddress } from "@/utils/location";

interface SmartPickWebResultCardProps {
  webResult: WebResult;
}

/** A place from around the web (not yet curated in LocalNotes) surfaced near the user. */
export function SmartPickWebResultCard({ webResult }: SmartPickWebResultCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const showToast = useToastStore((s) => s.show);
  const photoUrl = resolveImageUrl(webResult.image_url);

  const handleOpenWebsite = () => {
    const website = webResult.website?.trim();
    if (!website) {
      showToast({ type: 'info', message: t('smartPick.noWebsite') });
      return;
    }
    const url = website.startsWith('http') ? website : `https://${website}`;
    void Linking.openURL(url);
  };

  const handleSave = () => {
    const { resetCreate, setItems } = useListFormStore.getState();
    resetCreate();
    setItems('create', [mapWebResultToPickDraft(webResult)]);
    router.push('/(app)/(stack)/lists/new' as never);
  };

  return (
    <Pressable
      onPress={handleOpenWebsite}
      className="flex-row gap-3 rounded-2xl border border-gray-200 bg-card p-2.5 cursor-pointer dark:border-dk-line dark:bg-dk-page"
    >
      <View className="h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-soft dark:bg-dk-card">
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} className="h-full w-full" resizeMode="cover" />
        ) : (
          <Globe size={18} color="#D1D5DB" />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text" numberOfLines={1}>
          {webResult.name}
        </Text>
        {webResult.address ? (
          <Text className="font-geist text-[11px] text-gray-400 dark:text-dk-faint" numberOfLines={1}>
            {extractCityFromAddress(webResult.address)}
          </Text>
        ) : null}
        {webResult.why_it_fits ? (
          <Text
            className="font-fraunces text-[11px] italic text-gray-500 dark:text-dk-muted"
            numberOfLines={2}
          >
            {webResult.why_it_fits}
          </Text>
        ) : null}
      </View>
      <LocalNotesButton
        label={t('smartPick.saveIt')}
        onPress={handleSave}
        size="xs"
        variant="brand"
        isWidthFull={false}
        className="shrink-0 self-center px-3"
      />
    </Pressable>
  );
}
