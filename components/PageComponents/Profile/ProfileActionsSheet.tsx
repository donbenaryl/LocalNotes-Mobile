import { Pressable, Text, View } from "react-native";
import { Ban, Flag, type LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { COLORS } from "@/constants/colors";

export type ProfileActionKey = "report" | "block";

interface ProfileActionsSheetProps {
  visible: boolean;
  onClose: () => void;
  displayName: string;
  onAction: (action: ProfileActionKey) => void;
  /** When false, hide Report and Block (e.g. other business profiles). */
  showSafetyActions?: boolean;
}

export function ProfileActionsSheet({
  visible,
  onClose,
  displayName,
  onAction,
  showSafetyActions = true,
}: ProfileActionsSheetProps) {
  const { t } = useTranslation();
  const shortName = displayName.split(" ")[0] || displayName;

  const rows: {
    key: ProfileActionKey;
    label: string;
    icon: LucideIcon;
    destructive?: boolean;
  }[] = [];

  if (showSafetyActions) {
    rows.push(
      {
        key: "report",
        label: t("profile.safety.report"),
        icon: Flag,
        destructive: true,
      },
      {
        key: "block",
        label: t("profile.safety.block", { name: shortName }),
        icon: Ban,
        destructive: true,
      },
    );
  }

  return (
    <Modal visible={visible} onClose={onClose} position="bottom">
      <View>
        {rows.map((row, index) => {
          const Icon = row.icon;
          const iconColor = row.destructive ? COLORS.error : COLORS.gray700;
          return (
            <Pressable
              key={row.key}
              onPress={() => onAction(row.key)}
              accessibilityRole="button"
              className={`flex-row items-center gap-3 py-3.5 ${
                index < rows.length - 1
                  ? "border-b border-gray-100 dark:border-dk-line"
                  : ""
              } active:opacity-70`}
            >
              <Icon size={20} color={iconColor} strokeWidth={2} />
              <Text
                className={`flex-1 font-geist text-[15px] ${
                  row.destructive
                    ? "text-red-500"
                    : "text-ink dark:text-dk-text"
                }`}
              >
                {row.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Modal>
  );
}
