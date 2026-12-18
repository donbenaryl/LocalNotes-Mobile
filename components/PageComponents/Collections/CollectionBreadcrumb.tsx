import { useRef, type ComponentRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import type { CollectionBreadcrumbEntry } from "@/http/collection-api/types";
import { cn } from "@/utils/cn";
import { buildCollectionHref, type CollectionOrigin } from "@/utils/collectionMenu";

interface CollectionBreadcrumbProps {
  /** Ancestors, root first (from the detail payload). */
  ancestors: CollectionBreadcrumbEntry[];
  /** Name of the collection being viewed (last segment, not tappable). */
  currentName: string;
  origin?: CollectionOrigin;
  onOpenCollection?: (collectionId: string) => void;
  /** Show the current name even for a root collection (when it doubles as the title). */
  alwaysShowCurrent?: boolean;
  className?: string;
}

/** `Food > Asia > Tokyo`. Ancestors the viewer cannot open show as a neutral label. */
export function CollectionBreadcrumb({
  ancestors,
  currentName,
  origin,
  onOpenCollection,
  alwaysShowCurrent = false,
  className,
}: CollectionBreadcrumbProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  if (ancestors.length === 0 && !alwaysShowCurrent) return null;

  return (
    <ScrollView
      ref={scrollRef}
      onContentSizeChange={() => {
        if (alwaysShowCurrent) scrollRef.current?.scrollToEnd({ animated: false });
      }}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t("collections.detail.breadcrumbA11y")}
      contentContainerStyle={{ alignItems: "center", gap: 4 }}
      className={cn("mb-2 flex-grow-0", className)}
    >
      {ancestors.map((entry, index) => (
        <View key={entry.id ?? `hidden-${index}`} className="flex-row items-center gap-1">
          {entry.is_accessible && entry.id ? (
            <Pressable
              onPress={() =>
                onOpenCollection
                  ? onOpenCollection(entry.id as string)
                  : router.push(buildCollectionHref(entry.id as string, origin))
              }
              accessibilityRole="link"
              accessibilityLabel={t("collections.detail.openAncestorA11y", { name: entry.name })}
              hitSlop={6}
              className="cursor-pointer active:opacity-70"
            >
              <Text className="font-geist text-lg text-gray-500 dark:text-dk-muted">
                {entry.name}
              </Text>
            </Pressable>
          ) : (
            <Text className="font-geist text-lg text-gray-400 dark:text-dk-muted">
              {t("collections.detail.hiddenAncestor")}
            </Text>
          )}
          <ChevronRight size={14} color={iconColor} />
        </View>
      ))}
      <Text className="font-geist-semibold text-lg text-ink dark:text-dk-text">{currentName}</Text>
    </ScrollView>
  );
}
