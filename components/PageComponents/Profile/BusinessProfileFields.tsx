import { useState, type ReactNode } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { ChevronDown, MapPin, Plus, X } from "lucide-react-native";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { TextInput, type TextInputAiAssist } from "@/components/ui/TextInput";
import { InputHint } from "@/components/ui/InputHint";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { Modal } from "@/components/ui/Modal";
import {
  ImageUploadField,
  type UploadedImageFile,
} from "@/components/ui/ImageUploadField";
import {
  BusinessDocumentsField,
  type NewBusinessDocument,
} from "@/components/PageComponents/Profile/BusinessDocumentsField";
import { SocialLinkInputs } from "@/components/PageComponents/Profile/SocialLinkInputs";
import { cn } from "@/utils/cn";
import {
  DISPLAY_SOCIAL_NETWORKS,
  type BusinessSocialValues,
} from "@/utils/socialLinks";
import {
  formatMb,
  type BusinessMediaLimits,
} from "@/constants/businessMediaLimits";
import type {
  BusinessLocation,
  BusinessMediaDAO,
  BusinessTypeRequirementDAO,
  ProfileDetails,
} from "@/http/business-api/types";
import {
  WEEKDAY_KEYS,
  dateFromHhmm,
  formatTimeLabel,
  hhmmFromDate,
  type OpeningHours,
  type WeekdayKey,
} from "@/utils/openingHours";
import { formatFullAddress } from "@/utils/location";

export type BusinessBranchListItem = {
  id: string;
  name: string;
  location: BusinessLocation;
  openingHours: OpeningHours;
};

export type BusinessProfileFormValues = {
  businessName: string;
  businessType: string;
  businessBio: string;
  contactEmail: string;
  phoneNumber: string;
  businessWebsite: string;
  /** Business-wide social links. When omitted, the social section is hidden. */
  socialLinks?: BusinessSocialValues;
  logoUrl: string | null;
  logoFiles: UploadedImageFile[];
  logoDeleted: boolean;
  /** Existing public media from the API (gallery + docs). */
  existingMedia: BusinessMediaDAO[];
  removedMediaIds: string[];
  newGalleryFiles: UploadedImageFile[];
  newDocuments: NewBusinessDocument[];
  branches: BusinessBranchListItem[];
};

interface BusinessProfileFieldsProps {
  values: BusinessProfileFormValues;
  onChange: (next: BusinessProfileFormValues) => void;
  editable?: boolean;
  showSectionLabel?: boolean;
  onPressBusinessType: () => void;
  onAddBranch: () => void;
  onRemoveBranch: (branchId: string) => void;
  onEditBranch: (branchId: string) => void;
  addBranchIconColor?: string;
  /** Optional content rendered above the business fields (e.g. contact name). */
  header?: ReactNode;
  contactEmailHint?: string;
  /** Type-specific details for the selected business type; hidden when empty. */
  requirements?: BusinessTypeRequirementDAO[];
  profileDetails?: ProfileDetails;
  onChangeProfileDetails?: (next: ProfileDetails) => void;
  /** Gallery + menu/docs; omit on convert-to-business (no business id yet). */
  showMedia?: boolean;
  mediaLimits?: BusinessMediaLimits;
  onUpgradePress?: () => void;
  /**
   * AI "Write with AI / Polish / Undo" for the bio. Omit where no business exists yet
   * (convert-to-business): the button is hidden there, the mic still works.
   */
  bioAi?: TextInputAiAssist;
}

function TimeChip({
  label,
  value,
  placeholder,
  disabled,
  onPick,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  disabled?: boolean;
  onPick: () => void;
}) {
  return (
    <Pressable
      onPress={onPick}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-w-[88px] flex-1 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 dark:border-dk-border dark:bg-dk-card"
    >
      <Text className="font-geist text-[10px] uppercase tracking-wider text-gray-400 dark:text-dk-faint">
        {label}
      </Text>
      <Text
        className={cn(
          "mt-0.5 font-geist text-sm",
          value ? "text-ink dark:text-dk-text" : "text-gray-400 dark:text-dk-faint",
        )}
      >
        {value ? formatTimeLabel(value) : placeholder}
      </Text>
    </Pressable>
  );
}

export function OpeningHoursEditor({
  hours,
  editable,
  onChange,
}: {
  hours: OpeningHours;
  editable: boolean;
  onChange: (next: OpeningHours) => void;
}) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState<{
    day: WeekdayKey;
    field: "open" | "close";
  } | null>(null);
  const [draftTime, setDraftTime] = useState(() => dateFromHhmm(null));

  function setDayField(day: WeekdayKey, field: "open" | "close", value: string | null) {
    const current = hours[day] ?? { open: null, close: null };
    onChange({
      ...hours,
      [day]: { ...current, [field]: value },
    });
  }

  function clearDay(day: WeekdayKey) {
    onChange({
      ...hours,
      [day]: { open: null, close: null },
    });
  }

  function openPicker(day: WeekdayKey, field: "open" | "close") {
    const current = hours[day]?.[field] ?? null;
    setDraftTime(dateFromHhmm(current));
    setPicking({ day, field });
  }

  function handlePickerChange(event: DateTimePickerEvent, date?: Date) {
    if (event.type === "dismissed" || !date) return;
    setDraftTime(date);
  }

  function commitDraft() {
    if (!picking) return;
    setDayField(picking.day, picking.field, hhmmFromDate(draftTime));
    setPicking(null);
  }

  const pickingTitle =
    picking != null
      ? `${t(`editProfile.business.weekdays.${picking.day}`)} · ${
          picking.field === "open"
            ? t("editProfile.business.hoursOpen")
            : t("editProfile.business.hoursClose")
        }`
      : undefined;

  return (
    <View className="gap-3 pb-4">
      {WEEKDAY_KEYS.map((day) => {
        const entry = hours[day] ?? { open: null, close: null };
        return (
          <View key={day} className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                {t(`editProfile.business.weekdays.${day}`)}
              </Text>
              {entry.open || entry.close ? (
                <Pressable
                  onPress={() => clearDay(day)}
                  disabled={!editable}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text className="font-geist text-xs text-brand dark:text-dk-text">
                    {t("editProfile.business.hoursClear")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View className="flex-row gap-2">
              <TimeChip
                label={t("editProfile.business.hoursOpen")}
                value={entry.open}
                placeholder={t("editProfile.business.hoursUnset")}
                disabled={!editable}
                onPick={() => openPicker(day, "open")}
              />
              <TimeChip
                label={t("editProfile.business.hoursClose")}
                value={entry.close}
                placeholder={t("editProfile.business.hoursUnset")}
                disabled={!editable}
                onPick={() => openPicker(day, "close")}
              />
            </View>
          </View>
        );
      })}

      <Modal
        visible={picking != null}
        onClose={() => setPicking(null)}
        title={pickingTitle}
        position="bottom"
        footer={
          <LocalNotesButton
            label={t("common.done")}
            onPress={commitDraft}
            variant="dark"
          />
        }
      >
        <View className="items-center pb-4">
          <DateTimePicker
            value={draftTime}
            mode="time"
            display="spinner"
            onChange={handlePickerChange}
          />
        </View>
      </Modal>
    </View>
  );
}

export function BusinessProfileFields({
  values,
  onChange,
  editable = true,
  showSectionLabel = true,
  onPressBusinessType,
  onAddBranch,
  onRemoveBranch,
  onEditBranch,
  addBranchIconColor = "#6B7280",
  header,
  contactEmailHint,
  requirements = [],
  profileDetails = {},
  onChangeProfileDetails,
  showMedia = false,
  mediaLimits,
  onUpgradePress,
  bioAi,
}: BusinessProfileFieldsProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const placeholderColor = colorScheme === "dark" ? "#A79E92" : "#6C727F";

  function patch<K extends keyof BusinessProfileFormValues>(
    key: K,
    value: BusinessProfileFormValues[K],
  ) {
    onChange({ ...values, [key]: value });
  }

  const existingLogoImages =
    values.logoUrl && !values.logoDeleted
      ? [{ id: "logo", url: values.logoUrl }]
      : [];

  const existingGalleryImages = values.existingMedia
    .filter(
      (item) =>
        item.media_type === "image" && !values.removedMediaIds.includes(item.id),
    )
    .map((item) => ({ id: item.id, url: item.url }));

  const existingDocuments = values.existingMedia.filter(
    (item) => item.media_type === "pdf",
  );

  return (
    <>
      {showSectionLabel ? (
        <Text className="px-6 pt-6 pb-2 font-geist-medium text-xs text-gray-400 dark:text-dk-faint uppercase tracking-wider">
          {t("editProfile.business.section")}
        </Text>
      ) : null}

      {header}

      <View className="px-6 gap-4 bg-card dark:bg-dk-page py-4">
        <TextInput
          label={t("editProfile.business.name")}
          value={values.businessName}
          onChangeText={(value) => patch("businessName", value)}
          placeholder={t("editProfile.business.namePlaceholder")}
          placeholderTextColor={placeholderColor}
          editable={editable}
        />

        <View>
          <Text className="mb-1.5 font-geist-medium text-sm text-gray-700 dark:text-dk-body">
            {t("editProfile.business.type")}
          </Text>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              onPressBusinessType();
            }}
            disabled={!editable}
            accessibilityRole="button"
            className="h-14 flex-row items-center rounded-xl border border-gray-100 bg-gray-50 px-4 dark:border-dk-border dark:bg-dk-card"
          >
            <Text
              className={cn(
                "flex-1 font-geist text-base",
                values.businessType
                  ? "text-ink dark:text-dk-text"
                  : "text-gray-400 dark:text-dk-faint",
              )}
            >
              {values.businessType || t("editProfile.business.typePlaceholder")}
            </Text>
            <ChevronDown size={18} color="#9CA3AF" />
          </Pressable>
        </View>

        <TextInput
          label={t("editProfile.business.bio")}
          value={values.businessBio}
          onChangeText={(value) => patch("businessBio", value)}
          placeholder={t("editProfile.business.bioPlaceholder")}
          placeholderTextColor={placeholderColor}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          editable={editable}
          ai={bioAi}
          enableVoice={editable}
        />

        <TextInput
          label={t("editProfile.business.contactEmail")}
          value={values.contactEmail}
          onChangeText={(value) => patch("contactEmail", value)}
          placeholder={t("editProfile.business.contactEmailPlaceholder")}
          placeholderTextColor={placeholderColor}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={editable}
        />
        {contactEmailHint ? <InputHint hint={contactEmailHint} /> : null}

        <TextInput
          label={t("editProfile.business.phone")}
          value={values.phoneNumber}
          onChangeText={(value) => patch("phoneNumber", value)}
          placeholder={t("editProfile.business.phonePlaceholder")}
          placeholderTextColor={placeholderColor}
          keyboardType="phone-pad"
          editable={editable}
        />

        <TextInput
          label={t("editProfile.business.website")}
          value={values.businessWebsite}
          onChangeText={(value) => patch("businessWebsite", value)}
          placeholder={t("editProfile.business.websitePlaceholder")}
          placeholderTextColor={placeholderColor}
          keyboardType="url"
          autoCapitalize="none"
          editable={editable}
        />

        {values.socialLinks ? (
          <View className="gap-4">
            <FieldLabel label={t("editProfile.business.socialLinks")} />
            <Text className="-mt-2 font-geist text-xs text-gray-500 dark:text-dk-muted">
              {t("editProfile.business.socialLinksHelper")}
            </Text>
            <SocialLinkInputs
              networks={DISPLAY_SOCIAL_NETWORKS}
              values={values.socialLinks}
              onChange={(network, value) =>
                patch("socialLinks", {
                  ...(values.socialLinks as BusinessSocialValues),
                  [network]: value,
                })
              }
              editable={editable}
            />
          </View>
        ) : null}

        <ImageUploadField
          label={t("editProfile.business.logo")}
          helperText={t("editProfile.business.logoHelper")}
          maxFiles={1}
          existingImages={existingLogoImages}
          onRemoveExisting={() => {
            onChange({
              ...values,
              logoDeleted: true,
              logoUrl: null,
            });
          }}
          newFiles={values.logoFiles}
          onAppendNewFiles={(files) => {
            onChange({
              ...values,
              logoDeleted: false,
              logoFiles: files.map((file) => ({
                uri: file.uri,
                file,
              })),
            });
          }}
          onRemoveNewAt={() => patch("logoFiles", [])}
        />

        {showMedia && mediaLimits ? (
          <>
            <ImageUploadField
              label={t("editProfile.business.gallery")}
              helperText={t("editProfile.business.galleryHelper", {
                max: mediaLimits.maxImages,
                size: formatMb(mediaLimits.maxImageBytes),
              })}
              maxFiles={mediaLimits.maxImages}
              allowsMultipleSelection
              existingImages={existingGalleryImages}
              onRemoveExisting={(id) =>
                patch("removedMediaIds", [...values.removedMediaIds, id])
              }
              newFiles={values.newGalleryFiles}
              onAppendNewFiles={(files) => {
                const room = Math.max(
                  mediaLimits.maxImages -
                    existingGalleryImages.length -
                    values.newGalleryFiles.length,
                  0,
                );
                const accepted = files.slice(0, room).map((file) => ({
                  uri: file.uri,
                  file,
                }));
                if (accepted.length === 0) return;
                patch("newGalleryFiles", [
                  ...values.newGalleryFiles,
                  ...accepted,
                ]);
              }}
              onRemoveNewAt={(index) =>
                patch(
                  "newGalleryFiles",
                  values.newGalleryFiles.filter((_, i) => i !== index),
                )
              }
            />
            {!mediaLimits.isPaid &&
            existingGalleryImages.length + values.newGalleryFiles.length >=
              mediaLimits.maxImages &&
            onUpgradePress ? (
              <View className="gap-2 rounded-xl bg-soft px-3 py-3 dark:bg-dk-elevated">
                <Text className="font-geist text-xs text-gray-600 dark:text-dk-muted">
                  {t("editProfile.business.galleryUpgradeHint")}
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

            <BusinessDocumentsField
              existing={existingDocuments}
              newFiles={values.newDocuments}
              removedIds={values.removedMediaIds}
              limits={mediaLimits}
              editable={editable}
              onRemoveExisting={(id) =>
                patch("removedMediaIds", [...values.removedMediaIds, id])
              }
              onAppend={(doc) =>
                patch("newDocuments", [...values.newDocuments, doc])
              }
              onRemoveNewAt={(index) =>
                patch(
                  "newDocuments",
                  values.newDocuments.filter((_, i) => i !== index),
                )
              }
              onChangeNewTitle={(index, title) =>
                patch(
                  "newDocuments",
                  values.newDocuments.map((doc, i) =>
                    i === index ? { ...doc, title } : doc,
                  ),
                )
              }
              onUpgradePress={onUpgradePress}
            />
          </>
        ) : null}
      </View>

      {requirements.length > 0 && onChangeProfileDetails ? (
        <>
          <View className="px-6 pt-6 pb-2">
            <Text className="font-geist-medium text-xs text-gray-400 dark:text-dk-faint uppercase tracking-wider">
              {t("editProfile.business.importantInfoSection")}
            </Text>
            <Text className="mt-1 font-geist text-xs text-gray-400 dark:text-dk-faint">
              {t("editProfile.business.importantInfoHelper", {
                type: values.businessType.toLowerCase(),
              })}
            </Text>
          </View>
          <View className="px-6 gap-4 bg-card dark:bg-dk-page py-4">
            {requirements.map((requirement) => (
              <TextInput
                key={requirement.key}
                label={requirement.label}
                value={profileDetails[requirement.key] ?? ""}
                onChangeText={(value) =>
                  onChangeProfileDetails({
                    ...profileDetails,
                    [requirement.key]: value,
                  })
                }
                placeholder={requirement.help_text}
                placeholderTextColor={placeholderColor}
                maxLength={500}
                autoCapitalize={requirement.key === "menu_url" ? "none" : "sentences"}
                keyboardType={requirement.key === "menu_url" ? "url" : "default"}
                editable={editable}
              />
            ))}
          </View>
        </>
      ) : null}

      <View className="px-6 pt-6 pb-2 flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="font-geist-medium text-xs text-gray-400 dark:text-dk-faint uppercase tracking-wider">
            {t("editProfile.business.branchesSection")}
          </Text>
          <Text className="mt-1 font-geist text-xs text-gray-400 dark:text-dk-faint">
            {t("editProfile.business.branchesHelper")}
          </Text>
        </View>
        <LocalNotesButton
          label={t("editProfile.business.addBranch")}
          onPress={onAddBranch}
          variant="light"
          size="sm"
          isWidthFull={false}
          leftIcon={<Plus size={14} color={addBranchIconColor} />}
          disabled={!editable}
        />
      </View>
      <View className="px-6 pb-4 gap-3">
        {values.branches.length === 0 ? (
          <Text className="py-4 text-center font-geist text-sm text-gray-400 dark:text-dk-faint">
            {t("editProfile.business.noBranches")}
          </Text>
        ) : (
          values.branches.map((branch) => (
            <View
              key={branch.id}
              className="rounded-xl border border-gray-100 bg-card px-4 py-3 dark:border-dk-border dark:bg-dk-page"
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 flex-row items-start gap-3 pr-3">
                  <MapPin size={18} color="#6B7280" />
                  <View className="flex-1">
                    <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                      {branch.name}
                    </Text>
                    {/* Branch Address */}
                    <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                      {formatFullAddress(branch.location)}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => onRemoveBranch(branch.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t("editProfile.business.removeBranch")}
                  hitSlop={8}
                  className="p-1"
                  disabled={!editable}
                >
                  <X size={16} color="#9CA3AF" />
                </Pressable>
              </View>
              <Pressable
                onPress={() => onEditBranch(branch.id)}
                disabled={!editable}
                accessibilityRole="button"
                className="mt-3 self-start"
              >
                <Text className="font-geist-semibold text-xs text-brand dark:text-dk-text">
                  {t("editProfile.business.editBranch")}
                </Text>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </>
  );
}
