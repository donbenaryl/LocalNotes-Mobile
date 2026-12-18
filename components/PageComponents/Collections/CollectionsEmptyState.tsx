import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { Folder, Plus } from "lucide-react-native";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { LNText } from "@/components/ui/LNText";

interface CollectionsEmptyStateProps {
  onCreate?: () => void;
  title?: string;
  description?: string;
  createLabel?: string;
}

/** Collections empty state: folder tile, headline, blurb and an optional centered create button. */
export function CollectionsEmptyState({
  onCreate,
  title,
  description,
  createLabel,
}: CollectionsEmptyStateProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className="w-full items-center px-6 py-16">
      <View className="mb-4 h-[72px] w-[72px] items-center justify-center rounded-2xl bg-soft dark:bg-dk-card">
        <Folder size={32} color={isDark ? "#F7F3EC" : "#1A1714"} strokeWidth={1.75} />
      </View>
      <LNText className="mb-2 text-center font-geist-bold text-2xl text-ink dark:text-dk-body">
        {title ?? t("collections.tab.emptyTitle")}
      </LNText>
      <LNText className="mb-4 text-center font-geist text-base leading-6 text-gray-500 dark:text-dk-body">
        {description ?? t("collections.tab.emptyDescription")}
      </LNText>
      {onCreate ? (
        <LocalNotesButton
          label={createLabel ?? t("collections.tab.create")}
          onPress={onCreate}
          variant="dark"
          size="md"
          isWidthFull={false}
          className="self-center"
          leftIcon={<Plus size={20} color={isDark ? "#1A1714" : "#FFFFFF"} />}
        />
      ) : null}
    </View>
  );
}
