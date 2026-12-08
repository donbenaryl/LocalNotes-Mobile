import { Suspense, lazy, useState } from "react";
import type { Ref } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput as RNTextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { TextInputInstance, TextInputProps as RNTextInputProps } from "react-native";
import { Sparkles, Undo2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { cn } from "@/utils/cn";

/** Lazy so screens that import TextInput without enableVoice never load speech natives. */
const VoiceDictation = lazy(() =>
  import("@/components/ui/VoiceDictation").then((m) => ({ default: m.VoiceDictation })),
);

/** State + handlers from `useAiTextAssist`; pass the hook result straight through. */
export interface TextInputAiAssist {
  run: () => void | Promise<void>;
  undo: () => void;
  isLoading: boolean;
  mode: "write" | "polish";
  canUndo: boolean;
  disabled: boolean;
  /** Small caption under the buttons (monthly allowance left, or why it is disabled). */
  hint?: string;
}

interface TextInputProps extends Omit<
  RNTextInputProps,
  "secureTextEntry" | "className"
> {
  label?: string;
  required?: boolean;
  hint?: string;
  isPassword?: boolean;
  error?: string;
  containerClassName?: string;
  labelClassName?: string;
  ref?: Ref<TextInputInstance>;
  /** Shows a "Write with AI" / "Polish" button and an "Undo" chip under the field. */
  ai?: TextInputAiAssist;
  /** Shows a mic button that dictates into the field (needs a build with expo-speech-recognition). */
  enableVoice?: boolean;
}

export function TextInput({
  ref,
  label,
  required,
  hint,
  isPassword = false,
  error,
  containerClassName,
  multiline = false,
  textAlignVertical,
  maxLength,
  value,
  labelClassName = "",
  style,
  ai,
  enableVoice = false,
  ...props
}: TextInputProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const isMultiline = multiline === true;
  const characterCount = typeof value === "string" ? value.length : 0;
  const shouldShowCounter = isMultiline && maxLength != null;

  return (
    <View className={cn("w-full", containerClassName)}>
      {label ? <FieldLabel label={label} required={required} hint={hint} className={labelClassName} /> : null}
      <View
        className={cn(
          "flex-row bg-gray-50 dark:bg-dk-card border rounded-xl px-4",
          isMultiline ? "relative items-start py-3 min-h-35" : "items-center h-14",
          error ? "border-error" : "border-gray-100 dark:border-dk-border",
        )}
      >
        <RNTextInput
          ref={ref}
          className={cn(
            "flex-1 text-ink dark:text-dk-text font-geist text-base py-0 text-[16px]",
            isMultiline && shouldShowCounter ? "pb-7" : "",
          )}
          placeholderTextColor="#6B7280"
          secureTextEntry={isPassword && !showPassword}
          autoCapitalize={isPassword ? "none" : props.autoCapitalize}
          multiline={multiline}
          maxLength={maxLength}
          value={value}
          textAlignVertical={
            isMultiline ? (textAlignVertical ?? "top") : (textAlignVertical ?? "center")
          }
          // Native styles keep iOS placeholders vertically centered and prevent descender clipping.
          style={[
            !isMultiline && {
              textAlignVertical: "center",
              includeFontPadding: false,
              lineHeight: 22,
            },
            style,
          ]}
          {...props}
        />
        {isPassword && !isMultiline && (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="cursor-pointer"
          >
            <Text className="text-gray-400 font-geist-medium text-sm">
              {showPassword ? "Hide" : "Show"}
            </Text>
          </TouchableOpacity>
        )}
        {shouldShowCounter ? (
          <Text
            className={cn(
              "absolute bottom-3 right-4 font-geist text-xs",
              characterCount > maxLength ? "text-error" : "text-gray-500 dark:text-dk-muted",
            )}
          >
            {characterCount} / {maxLength}
          </Text>
        ) : null}
      </View>
      {ai || enableVoice ? (
        <View>
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              {ai ? (
                <TouchableOpacity
                  onPress={() => void ai.run()}
                  disabled={ai.disabled || ai.isLoading}
                  accessibilityRole="button"
                  className={cn(
                    "h-8 flex-row items-center gap-1.5 rounded-full border border-gray-200 px-3 cursor-pointer dark:border-dk-border",
                    (ai.disabled || ai.isLoading) && "opacity-50",
                  )}
                >
                  {ai.isLoading ? (
                    <ActivityIndicator size="small" color="#6B7280" />
                  ) : (
                    <Sparkles size={14} color="#6B7280" />
                  )}
                  <Text className="font-geist-medium text-xs text-ink dark:text-dk-text">
                    {ai.isLoading
                      ? t("common.ai.working")
                      : ai.mode === "polish"
                        ? t("common.ai.polish")
                        : t("common.ai.writeWithAi")}
                  </Text>
                </TouchableOpacity>
              ) : null}
              {ai?.canUndo ? (
                <TouchableOpacity
                  onPress={ai.undo}
                  hitSlop={8}
                  accessibilityRole="button"
                  className="h-8 flex-row items-center gap-1 px-1 cursor-pointer"
                >
                  <Undo2 size={14} color="#6B7280" />
                  <Text className="font-geist-medium text-xs text-gray-500 dark:text-dk-muted">
                    {t("common.ai.undo")}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {enableVoice ? (
              <Suspense fallback={null}>
                <VoiceDictation
                  value={typeof value === "string" ? value : ""}
                  maxLength={maxLength}
                  onChangeText={props.onChangeText}
                />
              </Suspense>
            ) : null}
          </View>
          {ai?.hint ? (
            <Text className="mt-1 font-geist text-xs text-gray-500 dark:text-dk-muted">
              {ai.hint}
            </Text>
          ) : null}
        </View>
      ) : null}
      {error ? (
        <Text className="text-error text-xs mt-1 font-geist">{error}</Text>
      ) : null}
    </View>
  );
}
