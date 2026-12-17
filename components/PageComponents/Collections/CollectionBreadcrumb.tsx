import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionBreadcrumbEntry } from "@/http/collection-api/types";

interface CollectionBreadcrumbProps {
  /** Ancestors, root first (from the detail payload). */
  ancestors: CollectionBreadcrumbEntry[];
  /** Name of the collection being viewed (last segment, not tappable). */
  currentName: string;
}

/** `Food > Asia > Tokyo`. Ancestors the viewer cannot open show as a neutral label. */
export function CollectionBreadcrumb({ ancestors, currentName }: CollectionBreadcrumbProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  if (ancestors.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t("collections.detail.breadcrumbA11y")}
      contentContainerStyle={{ alignItems: "center", gap: 4 }}
      className="mb-2 flex-grow-0"
    >
      {ancestors.map((entry, index) => (
        <View key={entry.id ?? `hidden-${index}`} className="flex-row items-center gap-1">
          {entry.is_accessible && entry.id ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/collections/[collectionId]",
                  params: { collectionId: entry.id as string },
                })
              }
              accessibilityRole="link"
              accessibilityLabel={t("collections.detail.openAncestorA11y", { name: entry.name })}
              hitSlop={6}
              className="cursor-pointer active:opacity-70"
            >
              <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
                {entry.name}
              </Text>
            </Pressable>
          ) : (
            <Text className="font-geist text-sm text-gray-400 dark:text-dk-muted">
              {t("collections.detail.hiddenAncestor")}
            </Text>
          )}
          <ChevronRight size={14} color={iconColor} />
        </View>
      ))}
      <Text className="font-geist-semibold text-sm text-ink dark:text-dk-text">{currentName}</Text>
    </ScrollView>
  );
}
