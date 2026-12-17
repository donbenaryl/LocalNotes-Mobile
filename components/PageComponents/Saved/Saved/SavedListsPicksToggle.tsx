import { Toggle } from "@/components/ui/Toggle";

export type SavedSubTab = "collections" | "lists" | "picks" | "businesses";

interface SavedListsPicksToggleProps {
  activeTab: SavedSubTab;
  onChange: (tab: SavedSubTab) => void;
  collectionsLabel: string;
  listsLabel: string;
  picksLabel: string;
  businessesLabel: string;
}

export function SavedListsPicksToggle({
  activeTab,
  onChange,
  collectionsLabel,
  listsLabel,
  picksLabel,
  businessesLabel,
}: SavedListsPicksToggleProps) {
  return (
    <Toggle
      value={activeTab}
      onChange={onChange}
      options={[
        { value: "collections", label: collectionsLabel },
        { value: "lists", label: listsLabel },
        { value: "picks", label: picksLabel },
        { value: "businesses", label: businessesLabel },
      ]}
      className="mb-4 self-start"
    />
  );
}
