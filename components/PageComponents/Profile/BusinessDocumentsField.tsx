import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { FileText, Plus, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { TextInput } from "@/components/ui/TextInput";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { formatMb, type BusinessMediaLimits } from "@/constants/businessMediaLimits";
import type { BusinessMediaDAO } from "@/http/business-api/types";
import type { RNFile } from "@/http/types";
import { cn } from "@/utils/cn";

export type NewBusinessDocument = {
  uri: string;
  file: RNFile;
  title: string;
};

type BusinessDocumentsFieldProps = {
  existing: BusinessMediaDAO[];
  newFiles: NewBusinessDocument[];
  removedIds: string[];
  limits: BusinessMediaLimits;
  editable?: boolean;
  onRemoveExisting: (id: string) => void;
  onAppend: (doc: NewBusinessDocument) => void;
  onRemoveNewAt: (index: number) => void;
  onChangeNewTitle: (index: number, title: string) => void;
  onUpgradePress?: () => void;
  error?: string;
};

function guessMimeType(name: string, mimeType?: string | null): string {
  if (mimeType) return mimeType;
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export function BusinessDocumentsField({
  existing,
  newFiles,
  removedIds,
  limits,
  editable = true,
  onRemoveExisting,
  onAppend,
  onRemoveNewAt,
  onChangeNewTitle,
  onUpgradePress,
  error,
}: BusinessDocumentsFieldProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const muted = colorScheme === "dark" ? "#A79E92" : "#9CA3AF";
  const [pickError, setPickError] = useState<string | null>(null);

  const visibleExisting = existing.filter((item) => !removedIds.includes(item.id));
  const totalCount = visibleExisting.length + newFiles.length;
  const remaining = Math.max(limits.maxPdfs - totalCount, 0);
  const atCap = remaining <= 0;

  async function pickDocument() {
    setPickError(null);
    if (atCap) {
      setPickError(
        limits.isPaid
          ? t("editProfile.business.docsLimitPaid", { max: limits.maxPdfs })
          : t("editProfile.business.docsLimitFree", { max: limits.maxPdfs }),
      );
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    if (asset.size && asset.size > limits.maxPdfBytes) {
      setPickError(
        t("editProfile.business.docTooLarge", {
          max: formatMb(limits.maxPdfBytes),
        }),
      );
      return;
    }

    onAppend({
      uri: asset.uri,
      title: asset.name.replace(/\.pdf$/i, ""),
      file: {
        uri: asset.uri,
        name: asset.name,
        type: guessMimeType(asset.name, asset.mimeType),
      },
    });
  }

  return (
    <View className="gap-3">
      <View>
        <Text className="font-geist-medium text-sm text-gray-700 dark:text-dk-body">
          {t("editProfile.business.docs")}
        </Text>
        <Text className="mt-1 font-geist text-xs text-gray-500 dark:text-dk-muted">
          {t("editProfile.business.docsHelper", {
            max: limits.maxPdfs,
            size: formatMb(limits.maxPdfBytes),
          })}
        </Text>
      </View>

      {visibleExisting.map((item) => (
        <View
          key={item.id}
          className="flex-row items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-3 dark:border-dk-border dark:bg-dk-card"
        >
          <FileText size={20} color={muted} />
          <View className="min-w-0 flex-1">
            <Text
              className="font-geist-medium text-sm text-ink dark:text-dk-text"
              numberOfLines={1}
            >
              {item.title?.trim() || t("editProfile.business.docUntitled")}
            </Text>
            <Text className="font-geist text-xs text-gray-400 dark:text-dk-faint" numberOfLines={1}>
              {resolveImageUrl(item.url) ?? item.url}
            </Text>
          </View>
          {editable ? (
            <Pressable
              onPress={() => onRemoveExisting(item.id)}
              accessibilityRole="button"
              accessibilityLabel={t("editProfile.business.docRemove")}
              className="h-8 w-8 items-center justify-center rounded-full bg-ink"
            >
              <X size={14} color="#FFF" />
            </Pressable>
          ) : null}
        </View>
      ))}

      {newFiles.map((item, index) => (
        <View
          key={item.uri}
          className="gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-dk-border dark:bg-dk-card"
        >
          <View className="flex-row items-center gap-3">
            <FileText size={20} color={muted} />
            <Text
              className="min-w-0 flex-1 font-geist text-sm text-ink dark:text-dk-text"
              numberOfLines={1}
            >
              {item.file.name}
            </Text>
            {editable ? (
              <Pressable
                onPress={() => onRemoveNewAt(index)}
                accessibilityRole="button"
                className="h-8 w-8 items-center justify-center rounded-full bg-ink"
              >
                <X size={14} color="#FFF" />
              </Pressable>
            ) : null}
          </View>
          <TextInput
            label={t("editProfile.business.docTitle")}
            value={item.title}
            onChangeText={(value) => onChangeNewTitle(index, value)}
            placeholder={t("editProfile.business.docTitlePlaceholder")}
            editable={editable}
          />
        </View>
      ))}

      {editable && !atCap ? (
        <Pressable
          onPress={() => void pickDocument()}
          className={cn(
            "flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 dark:border-dk-border",
          )}
        >
          <Plus size={16} color={muted} />
          <Text className="font-geist-medium text-sm text-gray-600 dark:text-dk-muted">
            {t("editProfile.business.docAdd")}
          </Text>
        </Pressable>
      ) : null}

      {editable && atCap && !limits.isPaid && onUpgradePress ? (
        <View className="gap-2 rounded-xl bg-soft px-3 py-3 dark:bg-dk-elevated">
          <Text className="font-geist text-xs text-gray-600 dark:text-dk-muted">
            {t("editProfile.business.docsUpgradeHint")}
          </Text>
          <LocalNotesButton
            label={t("editProfile.business.upgradeInsights")}
            onPress={onUpgradePress}
            variant="light"
            size="sm"
            isWidthFull
          />
        </View>
      ) : null}

      {pickError || error ? (
        <Text className="font-geist text-xs text-error">{pickError ?? error}</Text>
      ) : null}
    </View>
  );
}
