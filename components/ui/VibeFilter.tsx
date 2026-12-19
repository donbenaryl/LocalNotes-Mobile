import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Search } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FilterHeader } from "@/components/ui/FilterHeader";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { Modal } from "@/components/ui/Modal";
import { TextInput } from "@/components/ui/TextInput";
import { VibeSection } from "@/components/ui/VibeSection";
import { useVibeOptions } from "@/hooks/useVibeOptions";
import { capVibes } from "@/utils/vibeFilterCollapse";

const FOOTER_CONTENT_PAD = 88;

interface VibeFilterProps {
  selectedVibes: string[];
  onVibesChange: (vibes: string[]) => void;
  onClear: () => void;
  contentBottomPad?: number;
  /** Hide the "Pick a vibe." header when embedded in another sheet. */
  showHeader?: boolean;
}

export function VibeFilter({
  selectedVibes,
  onVibesChange,
  onClear,
  contentBottomPad = FOOTER_CONTENT_PAD,
  showHeader = true,
}: VibeFilterProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const { mostPicked, moreVibes } = useVibeOptions(selectedVibes);

  function handleToggle(vibe: string) {
    const next = selectedVibes.includes(vibe)
      ? selectedVibes.filter((v) => v !== vibe)
      : [...selectedVibes, vibe];
    onVibesChange(next);
  }

  const query = searchQuery.trim().toLowerCase();
  const filteredMostPicked = mostPicked.filter(
    (v) => !query || v.toLowerCase().includes(query),
  );
  const filteredMoreVibes = moreVibes.filter(
    (v) => !query || v.toLowerCase().includes(query),
  );

  return (
    <View>
      {showHeader ? (
        <FilterHeader
          title="Pick a"
          accentTitle="vibe."
          actionLabel="Clear"
          onAction={onClear}
        />
      ) : null}

      <View className="relative mb-5">
        <TextInput
          placeholder="Search vibes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          autoCapitalize="none"
          containerClassName="mb-0"
          style={{ paddingLeft: 40 }}
        />
        <View className="pointer-events-none absolute bottom-0 left-4 top-0 justify-center">
          <Search size={18} color="#9CA3AF" />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        style={{ maxHeight: 300 }}
      >
        {filteredMostPicked.length > 0 && (
          <VibeSection
            label="Most Picked"
            vibes={capVibes(filteredMostPicked, query)}
            selectedVibes={selectedVibes}
            onToggle={handleToggle}
            forceExpanded={query.length > 0}
          />
        )}

        {filteredMoreVibes.length > 0 && (
          <VibeSection
            label="More Vibes"
            vibes={capVibes(filteredMoreVibes, query)}
            selectedVibes={selectedVibes}
            onToggle={handleToggle}
            forceExpanded={query.length > 0}
          />
        )}
      </ScrollView>

      {/* In-flow spacer so absolute Modal footer does not cover content. */}
      <View style={{ height: contentBottomPad }} />
    </View>
  );
}

interface VibeFilterModalProps {
  isVisible: boolean;
  onClose: () => void;
  selectedVibes: string[];
  onVibesChange: (vibes: string[]) => void;
  matchCount?: number;
}

export function VibeFilterModal({
  isVisible,
  onClose,
  selectedVibes,
  onVibesChange,
  matchCount,
}: VibeFilterModalProps) {
  const insets = useSafeAreaInsets();
  const [localVibes, setLocalVibes] = useState<string[]>(selectedVibes);

  const [seed, setSeed] = useState({ isVisible, selectedVibes });
  if (seed.isVisible !== isVisible || seed.selectedVibes !== selectedVibes) {
    setSeed({ isVisible, selectedVibes });
    if (isVisible) setLocalVibes(selectedVibes);
  }

  function handleApply() {
    onVibesChange(localVibes);
    onClose();
  }

  function handleClear() {
    setLocalVibes([]);
  }

  return (
    <Modal
      visible={isVisible}
      onClose={onClose}
      footer={
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 font-geist text-sm text-ink dark:text-dk-text">
            <Text className="font-geist-bold">{localVibes.length} vibes</Text>
            {matchCount !== undefined ? (
              <Text className="text-gray-500 dark:text-dk-muted">
                {" "}
                · {matchCount} lists match
              </Text>
            ) : null}
          </Text>
          <LocalNotesButton
            label="Apply →"
            onPress={handleApply}
            variant="dark"
            size="sm"
            isWidthFull={false}
          />
        </View>
      }
    >
      <VibeFilter
        selectedVibes={localVibes}
        onVibesChange={setLocalVibes}
        onClear={handleClear}
        contentBottomPad={FOOTER_CONTENT_PAD + insets.bottom}
      />
    </Modal>
  );
}
