import { Toggle } from "@/components/ui/Toggle";

export type SharedSubTab = "with-me" | "with-others";

interface SharedSubToggleProps {
  activeTab: SharedSubTab;
  onChange: (tab: SharedSubTab) => void;
  withMeLabel: string;
  withOthersLabel: string;
}

export function SharedSubToggle({
  activeTab,
  onChange,
  withMeLabel,
  withOthersLabel,
}: SharedSubToggleProps) {
  return (
    <Toggle
      value={activeTab}
      onChange={onChange}
      options={[
        { value: "with-me", label: withMeLabel },
        { value: "with-others", label: withOthersLabel },
      ]}
      className="mb-4 self-start"
    />
  );
}
