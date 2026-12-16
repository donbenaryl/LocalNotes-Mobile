import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, ImageIcon, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { ImageFullScreen } from "@/components/ui/ImageFullScreen";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { buildImagePreviewUris } from "@/utils/imageUploadPreview";
import { prepareImageForUpload } from "@/utils/prepareImageForUpload";
import type { RNFile } from "@/http/types";

export const DEFAULT_MAX_IMAGE_FILES = 4;

export interface UploadedImageFile {
  uri: string;
  file: RNFile;
}

export interface ExistingImage {
  id: string;
  url: string;
}

interface ImageUploadFieldProps {
  label?: string;
  required?: boolean;
  maxFiles?: number;
  allowsMultipleSelection?: boolean;
  existingImages?: ExistingImage[];
  onRemoveExisting?: (id: string) => void;
  newFiles: UploadedImageFile[];
  onAppendNewFiles: (files: RNFile[]) => void;
  onRemoveNewAt: (index: number) => void;
  modalTitle?: string;
  helperText?: string;
  error?: string;
}

function buildLabel(label: string, required: boolean, optionalSuffix: string): string {
  if (required) return label;
  return `${label} ${optionalSuffix}`;
}

export function ImageUploadField({
  label,
  required = false,
  maxFiles,
  allowsMultipleSelection = false,
  existingImages = [],
  onRemoveExisting,
  newFiles,
  onAppendNewFiles,
  onRemoveNewAt,
  modalTitle,
  helperText,
  error,
}: ImageUploadFieldProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const sheetIconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const [showPicker, setShowPicker] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const totalCount = existingImages.length + newFiles.length;
  const remaining = maxFiles === undefined ? undefined : Math.max(maxFiles - totalCount, 0);
  const canAddMore = remaining === undefined || remaining > 0;

  const displayLabel = useMemo(() => {
    if (!label) return undefined;
    return buildLabel(label, required, t("common.optional"));
  }, [label, required, t]);

  const previewUris = useMemo(
    () =>
      buildImagePreviewUris(
        existingImages.map((img) => img.url),
        newFiles.map((item) => item.uri),
      ),
    [existingImages, newFiles],
  );

  async function pickImage(source: "library" | "camera") {
    setShowPicker(false);
    if (!canAddMore) return;

    // iOS: wait for the modal to fully dismiss before presenting the native picker,
    // otherwise UIKit throws "presentation already in progress" and the picker silently aborts.
    await new Promise<void>((resolve) => setTimeout(resolve, 100));

    const permission =
      source === "library"
        ? await ImagePicker.requestMediaLibraryPermissionsAsync()
        : await ImagePicker.requestCameraPermissionsAsync();

    if (permission.status !== "granted") return;

    const result =
      source === "library"
        ? await ImagePicker.launchImageLibraryAsync({
            mediaTypes: "images",
            quality: 0.8,
            allowsMultipleSelection,
            // 0 means no limit.
            selectionLimit: allowsMultipleSelection ? (remaining ?? 0) : 1,
            orderedSelection: allowsMultipleSelection,
          })
        : await ImagePicker.launchCameraAsync({ quality: 0.8 });

    if (result.canceled || result.assets.length === 0) return;

    // selectionLimit is ignored on Android < 13 and on web.
    const assets = remaining === undefined ? result.assets : result.assets.slice(0, remaining);
    // Downscale + re-encode as JPEG so uploads are small enough to survive weak mobile networks
    // and always carry a valid MIME type (HEIC / extensionless URIs otherwise fail server-side).
    const prepared = await Promise.all(
      assets.map((asset, index) => prepareImageForUpload(asset, index)),
    );
    onAppendNewFiles(prepared);
  }

  const countHint =
    maxFiles !== undefined
      ? t("imageUpload.count", { current: totalCount, max: maxFiles })
      : undefined;

  return (
    <View className="gap-2">
      {displayLabel ? (
        <Text className="font-geist-medium text-sm text-gray-700 dark:text-dk-body">
          {displayLabel}
        </Text>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-row gap-2 mt-2">
        {existingImages.map((img, index) => (
          <View key={img.id} className="relative">
            <Pressable
              onPress={() => setPreviewIndex(index)}
              accessibilityRole="button"
              accessibilityLabel={t("imageUpload.previewPhoto")}
              className="cursor-pointer"
            >
              <Image source={{ uri: previewUris[index] }} className="w-20 h-20 rounded-xl" />
            </Pressable>
            {onRemoveExisting ? (
              <Pressable
                onPress={() => onRemoveExisting(img.id)}
                className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-ink items-center justify-center cursor-pointer"
              >
                <X size={12} color="#FFF" />
              </Pressable>
            ) : null}
          </View>
        ))}
        {newFiles.map((item, index) => (
          <View key={item.uri} className="relative">
            <Pressable
              onPress={() => setPreviewIndex(existingImages.length + index)}
              accessibilityRole="button"
              accessibilityLabel={t("imageUpload.previewPhoto")}
              className="cursor-pointer"
            >
              <Image
                source={{ uri: previewUris[existingImages.length + index] }}
                className="w-20 h-20 rounded-xl"
              />
            </Pressable>
            <Pressable
              onPress={() => onRemoveNewAt(index)}
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-ink items-center justify-center cursor-pointer"
            >
              <X size={12} color="#FFF" />
            </Pressable>
          </View>
        ))}
        {canAddMore ? (
          <Pressable
            onPress={() => setShowPicker(true)}
            className="w-20 h-20 rounded-xl border border-dashed border-gray-300 dark:border-dk-border items-center justify-center cursor-pointer"
          >
            <ImageIcon size={24} color="#9CA3AF" />
          </Pressable>
        ) : null}
      </ScrollView>

      {helperText || countHint ? (
        <Text className="text-xs text-gray-500 dark:text-dk-muted">
          {[helperText, countHint].filter(Boolean).join(" · ")}
        </Text>
      ) : null}

      {error ? <Text className="text-error text-xs font-geist">{error}</Text> : null}

      <Modal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        title={modalTitle ?? t("imageUpload.addPhoto")}
      >
        <View className="gap-3 pb-4">
          <Pressable
            onPress={() => void pickImage("library")}
            className="flex-row items-center gap-3 rounded-xl bg-gray-50 dark:bg-dk-card px-4 py-3 cursor-pointer"
          >
            <ImageIcon size={20} color={sheetIconColor} />
            <Text className="font-geist text-sm text-ink dark:text-dk-text">
              {t("imageUpload.chooseFromLibrary")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void pickImage("camera")}
            className="flex-row items-center gap-3 rounded-xl bg-gray-50 dark:bg-dk-card px-4 py-3 cursor-pointer"
          >
            <Camera size={20} color={sheetIconColor} />
            <Text className="font-geist text-sm text-ink dark:text-dk-text">
              {t("imageUpload.takePhoto")}
            </Text>
          </Pressable>
        </View>
      </Modal>

      {previewUris.length > 0 ? (
        <ImageFullScreen
          uris={previewUris}
          initialIndex={previewIndex ?? 0}
          visible={previewIndex !== null}
          onClose={() => setPreviewIndex(null)}
        />
      ) : null}
    </View>
  );
}
