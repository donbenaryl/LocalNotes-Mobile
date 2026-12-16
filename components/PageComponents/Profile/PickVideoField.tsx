import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Play, Video as VideoIcon, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { MAX_PICK_VIDEO_SECONDS } from "@/constants/pickVideo";
import type { PickVideo } from "@/http/list-api/types";
import { ImageFullScreen } from "@/components/ui/ImageFullScreen";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { preparePickVideo, type PreparedPickVideo } from "@/utils/pickVideo";
import { pickVideoReviewUri } from "@/utils/pickVideoMedia";
import { pickVideoErrorKey, toProgressPercent } from "@/utils/pickVideoSync";

interface PickVideoFieldProps {
  /** Ready video already saved on the pick (hidden once removed or replaced). */
  existingVideo?: PickVideo | null;
  /** Clip prepared on the phone, uploaded when the pick is saved. */
  newVideo: PreparedPickVideo | null;
  onPrepared: (video: PreparedPickVideo) => void;
  /** Removes the new clip, or marks the existing one for deletion on save. */
  onRemove: () => void;
  disabled?: boolean;
  /** Reports whether a picked clip is still being compressed / prepared. */
  onPreparingChange?: (preparing: boolean) => void;
}

export function PickVideoField({
  existingVideo,
  newVideo,
  onPrepared,
  onRemove,
  disabled = false,
  onPreparingChange,
}: PickVideoFieldProps) {
  const { t } = useTranslation();
  const [progress, setProgress] = useState<number | null>(null);
  const [errorKey, setErrorKey] = useState<ReturnType<typeof pickVideoErrorKey> | "profile.picks.videoPermissionDenied" | null>(null);
  const [reviewVisible, setReviewVisible] = useState(false);

  const isPreparing = progress !== null;

  useEffect(() => {
    onPreparingChange?.(isPreparing);
  }, [isPreparing, onPreparingChange]);

  useEffect(() => {
    return () => onPreparingChange?.(false);
  }, [onPreparingChange]);
  const thumbnailUri = newVideo
    ? newVideo.thumbFile.uri
    : existingVideo
      ? (resolveImageUrl(existingVideo.thumbnail_url) ?? existingVideo.thumbnail_url)
      : null;
  const hasVideo = thumbnailUri !== null;
  const reviewUri = pickVideoReviewUri(newVideo?.videoFile.uri, existingVideo);
  const reviewMedia = useMemo(
    () => (reviewUri ? [{ type: "video" as const, uri: reviewUri }] : []),
    [reviewUri],
  );

  async function pickVideo() {
    if (disabled || isPreparing) return;
    setErrorKey(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorKey("profile.picks.videoPermissionDenied");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "videos",
      // iOS shows its trim UI limited to this length. Passthrough (the default) copies the
      // original photo-library file and drops that trim, so export 720p, the same cap as
      // compression. Android has no trim UI; longer clips are rejected by preparePickVideo.
      allowsEditing: true,
      videoMaxDuration: MAX_PICK_VIDEO_SECONDS,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
      allowsMultipleSelection: false,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;

    setProgress(0);
    try {
      // Compress, thumbnail and check the 5 MB cap on the phone: no network call happens if it fails.
      // asset.duration is milliseconds and is the trimmed length when the file header is wrong.
      const prepared = await preparePickVideo(
        asset.uri,
        (p) => setProgress(toProgressPercent(p)),
        asset.duration,
      );
      onPrepared(prepared);
    } catch (error) {
      setErrorKey(pickVideoErrorKey(error));
    } finally {
      setProgress(null);
    }
  }

  return (
    <View className="gap-2">
      <Text className="font-geist-medium text-sm text-gray-700 dark:text-dk-body">
        {`${t("profile.picks.video")} ${t("common.optional")}`}
      </Text>

      <View className="flex-row items-center gap-3 mt-2">
        {hasVideo ? (
          <View className="relative">
            <Pressable
              onPress={() => setReviewVisible(true)}
              disabled={disabled || isPreparing || reviewUri === null}
              accessibilityRole="button"
              accessibilityLabel={t("profile.picks.playVideo")}
              className="cursor-pointer"
            >
              <Image source={{ uri: thumbnailUri }} className="w-20 h-20 rounded-xl" />
              <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
                <View className="w-8 h-8 rounded-full bg-black/50 items-center justify-center">
                  <Play size={14} color="#FFF" fill="#FFF" />
                </View>
              </View>
            </Pressable>
            <Pressable
              onPress={onRemove}
              disabled={disabled || isPreparing}
              accessibilityLabel={t("profile.picks.removeVideo")}
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-ink items-center justify-center cursor-pointer"
            >
              <X size={12} color="#FFF" />
            </Pressable>
          </View>
        ) : null}

        {/* One video per pick: the add control is replaced by "replace" once a clip is attached. */}
        <Pressable
          onPress={() => void pickVideo()}
          disabled={disabled || isPreparing}
          className="min-h-20 flex-1 flex-row items-center gap-2 rounded-xl border border-dashed border-gray-300 dark:border-dk-border px-3 cursor-pointer"
        >
          {isPreparing ? (
            <>
              <ActivityIndicator size="small" />
              <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                {t("profile.picks.videoCompressing", { percent: progress })}
              </Text>
            </>
          ) : (
            <>
              <VideoIcon size={20} color="#9CA3AF" />
              <Text className="font-geist text-sm text-ink dark:text-dk-text">
                {hasVideo ? t("profile.picks.replaceVideo") : t("profile.picks.addVideo")}
              </Text>
            </>
          )}
        </Pressable>
      </View>

      <Text className="text-xs text-gray-500 dark:text-dk-muted">{t("profile.picks.videoHint")}</Text>
      {errorKey ? <Text className="text-error text-xs font-geist">{t(errorKey)}</Text> : null}

      {reviewUri ? (
        <ImageFullScreen
          media={reviewMedia}
          visible={reviewVisible}
          onClose={() => setReviewVisible(false)}
        />
      ) : null}
    </View>
  );
}
