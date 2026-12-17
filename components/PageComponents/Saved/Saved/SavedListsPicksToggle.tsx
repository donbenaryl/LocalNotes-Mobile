import { Toggle } from "@/components/ui/Toggle";

export type SavedSubTab = "lists" | "picks" | "businesses";

interface SavedListsPicksToggleProps {
  activeTab: SavedSubTab;
  onChange: (tab: SavedSubTab) => void;
  listsLabel: string;
  picksLabel: string;
  businessesLabel: string;
}

export function SavedListsPicksToggle({
  activeTab,
  onChange,
  listsLabel,
  picksLabel,
  businessesLabel,
}: SavedListsPicksToggleProps) {
  return (
    <Toggle
      value={activeTab}
      onChange={onChange}
      options={[
        { value: "lists", label: listsLabel },
        { value: "picks", label: picksLabel },
        { value: "businesses", label: businessesLabel },
      ]}
      className="mb-4 self-start"
    />
  );
}
