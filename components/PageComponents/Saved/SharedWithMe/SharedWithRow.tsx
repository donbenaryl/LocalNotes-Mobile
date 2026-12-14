import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/utils/cn";
import type { SharedRecipientDAO } from "@/http/account-api/types";
import { getRecipientDisplayName } from "@/utils/sharedRecipients";

const MAX_AVATARS = 3;

interface SharedWithRowProps {
  recipients: SharedRecipientDAO[];
  /** Opens the full recipients list. */
  onPress?: () => void;
}

export function SharedWithRow({ recipients, onPress }: SharedWithRowProps) {
  const { t } = useTranslation();
  if (recipients.length === 0) return null;

  const usernameOf = (recipient: SharedRecipientDAO) =>
    getRecipientDisplayName(recipient, t("common.user"));
  const first = usernameOf(recipients[0]);
  const label =
    recipients.length === 1
      ? t("saved.sharedWithMe.sharedWithOne", { name: first })
      : t("saved.sharedWithMe.sharedWithMany", {
          name: first,
          count: recipients.length - 1,
        });

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      className="mt-2 cursor-pointer flex-row items-center gap-2 px-1"
    >
      <View className="flex-row">
        {recipients.slice(0, MAX_AVATARS).map((recipient, index) => (
          <View
            key={recipient.id}
            className={cn(
              "rounded-full border-2 border-page dark:border-dk-page",
              index === 0 ? "" : "-ml-2",
            )}
          >
            <Avatar
              name={usernameOf(recipient)}
              src={recipient.profile_image ?? undefined}
              size="xs2"
            />
          </View>
        ))}
      </View>
      <Text
        numberOfLines={1}
        className="shrink font-geist text-xs text-gray-500 dark:text-dk-muted"
      >
        {label}
      </Text>
      {onPress ? <ChevronRight size={14} color="#9CA3AF" /> : null}
    </Pressable>
  );
}
