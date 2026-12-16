import { Image, Pressable, Text, View } from 'react-native';
import { Pencil, Play, Trash2 } from 'lucide-react-native';
import { NoImage } from '@/components/ui/NoImage';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/useAuthStore';
import { resolveImageUrl } from '@/utils/httpHelpers';
import { pickVideoThumbnailUrl } from '@/utils/pickVideoMedia';
import { getPickDisplayName, getPickSubtitle } from '@/utils/listPickMappers';
import { isOthersCategoryName } from '@/utils/listCategories';
import { ListPickCreatorRow } from '@/components/PageComponents/List/ListPickCreatorRow';
import type { ListPickDraft } from '@/types/listForm';

interface ListFormPickRowProps {
  pick: ListPickDraft;
  onEdit: () => void;
  onDelete: () => void;
}

export function ListFormPickRow({ pick, onEdit, onDelete }: ListFormPickRowProps) {
  const user = useAuthStore((s) => s.user);
  const userPersonalityColor = user?.personalityColor;
  const photoUri =
    pick.existingImages?.[0]?.url
      ? resolveImageUrl(pick.existingImages[0].url) ?? pick.existingImages[0].url
      : pick.newFiles?.[0]?.uri;
  const videoThumbUri = photoUri
    ? null
    : pickVideoThumbnailUrl({ video: pick.existingVideo });
  const thumbnailUri = photoUri ?? videoThumbUri;

  const canEdit =
    !pick.owner || (user != null && pick.owner.id === user.id);
  const creator =
    pick.owner ??
    (user
      ? {
          id: user.id,
          name: user.fullName,
          username: user.username,
          first_name: user.firstName,
          last_name: user.lastName,
          profile_image: user.profileImageUrl ?? null,
        }
      : null);

  return (
    <View className="flex-row items-start gap-3 rounded-2xl border border-gray-200 bg-card p-3 dark:border-dk-border dark:bg-dk-card">
      {thumbnailUri ? (
        <View className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
          <Image source={{ uri: thumbnailUri }} className="h-full w-full" />
          {videoThumbUri ? (
            <View
              className="absolute inset-0 items-center justify-center bg-black/25"
              pointerEvents="none"
            >
              <Play size={14} color="#FFF" fill="#FFF" />
            </View>
          ) : null}
        </View>
      ) : (
        <NoImage
          personalityColor={pick.ownerPersonalityColor ?? userPersonalityColor}
          size="sm"
        />
      )}

      <View className="min-w-0 flex-1">
        <Text
          className="font-geist-semibold text-sm text-ink dark:text-dk-text"
          numberOfLines={1}
        >
          {getPickDisplayName(pick)}
        </Text>
        {getPickSubtitle(pick) ? (
          <Text
            className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted"
            numberOfLines={2}
          >
            {getPickSubtitle(pick)}
          </Text>
        ) : null}
        {pick.categories && pick.categories.length > 0 ? (
          <View className="mt-1 flex-row flex-wrap items-center gap-1">
            {pick.categories.map((category) => (
              <Badge
                key={category.id || category.name}
                label={isOthersCategoryName(category.name) ? (pick.others_name ?? category.name) : category.name}
                variant="secondary"
              />
            ))}
          </View>
        ) : null}
        {creator ? <ListPickCreatorRow owner={creator} /> : null}
      </View>

      <View className="flex-row items-center gap-2">
        {canEdit ? (
          <Pressable
            onPress={onEdit}
            className="h-9 w-9 items-center justify-center rounded-full border border-gray-200 dark:border-dk-border cursor-pointer"
          >
            <Pencil size={16} color="#9CA3AF" />
          </Pressable>
        ) : null}
        <Pressable
          onPress={onDelete}
          className="h-9 w-9 items-center justify-center rounded-full border border-gray-200 dark:border-dk-border cursor-pointer"
        >
          <Trash2 size={16} color="#9CA3AF" />
        </Pressable>
      </View>
    </View>
  );
}
