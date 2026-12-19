import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { ClickableText } from "@/components/ui/ClickableText";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { VibeChip } from "@/components/ui/VibeChip";
import { countFirstRow, hiddenCount } from "@/utils/vibeFilterCollapse";

const INITIAL_ROW_HEIGHT = 36;

interface VibeSectionProps {
  label: string;
  vibes: string[];
  selectedVibes: string[];
  onToggle: (vibe: string) => void;
  /** Show every chip and hide the toggle (e.g. while searching). */
  forceExpanded?: boolean;
}

export function VibeSection({
  label,
  vibes,
  selectedVibes,
  onToggle,
  forceExpanded = false,
}: VibeSectionProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? "#A79E92" : "#6C727F";
  const [isExpanded, setIsExpanded] = useState(false);
  const [layouts, setLayouts] = useState<Record<string, { y: number; height: number }>>({});

  function handleChipLayout(vibe: string, event: LayoutChangeEvent) {
    const { y, height } = event.nativeEvent.layout;
    setLayouts((prev) => {
      const current = prev[vibe];
      if (current && current.y === y && current.height === height) return prev;
      return { ...prev, [vibe]: { y, height } };
    });
  }

  const measured = vibes.flatMap((v) => (layouts[v] ? [layouts[v]] : []));
  const isMeasured = measured.length === vibes.length && vibes.length > 0;
  const firstRowCount = isMeasured ? countFirstRow(measured.map((m) => m.y)) : vibes.length;
  const hidden = isMeasured ? hiddenCount(vibes.length, firstRowCount) : 0;
  const rowHeight = isMeasured ? Math.max(...measured.map((m) => m.height)) : INITIAL_ROW_HEIGHT;

  const isCollapsed = !forceExpanded && !isExpanded;
  const showToggle = !forceExpanded && hidden > 0;

  return (
    <View className="mb-6">
      <View className="mb-3 flex-row items-center justify-between">
        <SectionLabel label={label} />
        {showToggle ? (
          <ClickableText
            onPress={() => setIsExpanded((prev) => !prev)}
            active={isExpanded}
            textClassName="text-sm"
            trailing={
              isExpanded ? (
                <ChevronUp size={14} color={iconColor} />
              ) : (
                <ChevronDown size={14} color={iconColor} />
              )
            }
          >
            {isExpanded
              ? t("common.vibeSection.showLess")
              : t("common.vibeSection.showMore", { count: hidden })}
          </ClickableText>
        ) : null}
      </View>
      <View
        className="flex-row flex-wrap gap-2"
        style={isCollapsed ? { height: rowHeight, overflow: "hidden" } : undefined}
      >
        {vibes.map((vibe, index) => (
          <VibeChip
            key={vibe}
            label={vibe}
            isSelected={selectedVibes.includes(vibe)}
            colorIndex={index}
            onPress={() => onToggle(vibe)}
            onLayout={(e) => handleChipLayout(vibe, e)}
          />
        ))}
      </View>
    </View>
  );
}
