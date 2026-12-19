import { Pressable, Text, type LayoutChangeEvent } from "react-native";

type VibeColor = "explorer" | "connector" | "curator" | "creator";

const COLOR_CYCLE: VibeColor[] = ["explorer", "connector", "curator", "creator"];

const SELECTED_CLASSES: Record<VibeColor, { container: string; text: string }> = {
  explorer: { container: "bg-explorer border-explorer", text: "text-white" },
  connector: { container: "bg-connector border-connector", text: "text-white" },
  curator: { container: "bg-curator border-curator", text: "text-white" },
  creator: { container: "bg-creator border-creator", text: "text-white" },
};

const UNSELECTED_CLASSES: Record<VibeColor, { container: string; text: string }> = {
  explorer: { container: "bg-transparent border-explorer", text: "text-explorer" },
  connector: { container: "bg-transparent border-connector", text: "text-connector" },
  curator: { container: "bg-transparent border-curator", text: "text-curator" },
  creator: { container: "bg-transparent border-creator", text: "text-creator" },
};

interface VibeChipProps {
  label: string;
  isSelected: boolean;
  colorIndex: number;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

export function VibeChip({ label, isSelected, colorIndex, onPress, onLayout }: VibeChipProps) {
  const color = COLOR_CYCLE[colorIndex % 4];
  const styles = isSelected ? SELECTED_CLASSES[color] : UNSELECTED_CLASSES[color];

  return (
    <Pressable
      onPress={onPress}
      onLayout={onLayout}
      className={`rounded-full border px-3.5 py-1.5 cursor-pointer ${styles.container}`}
    >
      <Text className={`font-geist-medium text-sm ${styles.text}`}>{label}</Text>
    </Pressable>
  );
}
