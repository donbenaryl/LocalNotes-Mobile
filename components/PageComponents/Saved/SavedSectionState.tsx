import type { ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { EmptyScreen } from "@/components/ui/EmptyScreen";

interface SavedSectionStateProps {
  isPending: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  emptyIcon?: ReactNode;
  emptyTitle: string;
  emptyDescription?: string;
  /** Replaces the default spinner while pending (e.g. skeleton placeholders). */
  pendingContent?: ReactNode;
  errorMessage?: string;
  retryLabel?: string;
  /** Call-to-action rendered under the empty state (e.g. a create button). */
  emptyAction?: ReactNode;
  children: ReactNode;
}

export function SavedSectionState({
  isPending,
  isError,
  isEmpty,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  pendingContent,
  errorMessage,
  retryLabel,
  emptyAction,
  children,
}: SavedSectionStateProps) {
  const { t } = useTranslation();

  if (isPending) {
    if (pendingContent) return <>{pendingContent}</>;
    return (
      <View className="items-center justify-center gap-3 py-12">
        <ActivityIndicator size="large" color="#1A1714" />
        <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
          {t("profile.lists.loading")}
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="items-center justify-center gap-4 py-12">
        <Text className="font-geist text-sm text-red-500">
          {errorMessage ?? t("profile.lists.error")}
        </Text>
        <LocalNotesButton
          label={retryLabel ?? t("profile.lists.retry")}
          onPress={onRetry}
          variant="dark"
          size="sm"
          isWidthFull={false}
        />
      </View>
    );
  }

  if (isEmpty) {
    return (
      <View className="items-center gap-4">
        <EmptyScreen
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          className="py-12"
        />
        {emptyAction}
      </View>
    );
  }

  return <>{children}</>;
}
