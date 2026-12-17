import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { RadioButton } from "@/components/ui/RadioButton";
import { UserSearchInput } from "@/components/ui/UserSearchInput";
import { VISIBILITY_OPTIONS } from "@/constants/visibility";
import type { ShareOption } from "@/types/listForm";
import type { searchUserDAO } from "@/http/account-api/types";

interface PrivacyOptionsProps {
  value: ShareOption;
  onChange: (value: ShareOption) => void;
  /** Resolved users for "Specific People". */
  selectedUsers: searchUserDAO[];
  /** Called with the full next list whenever a user is added/removed or cleared. */
  onSelectedUsersChange: (users: searchUserDAO[]) => void;
  /** Override labels/descriptions (e.g. collection wording). Defaults to the list wording. */
  options?: typeof VISIBILITY_OPTIONS;
}

/** Shared privacy picker used by the list and collection forms. */
export function PrivacyOptions({
  value,
  onChange,
  selectedUsers,
  onSelectedUsersChange,
  options = VISIBILITY_OPTIONS,
}: PrivacyOptionsProps) {
  const { t } = useTranslation();

  const handleSelect = (next: ShareOption) => {
    onChange(next);
    if (next !== "Specific People") {
      onSelectedUsersChange([]);
    }
  };

  const handleAddUser = (user: searchUserDAO) => {
    if (selectedUsers.some((u) => u.id === user.id)) return;
    onSelectedUsersChange([...selectedUsers, user]);
  };

  const handleRemoveUser = (userId: string) => {
    onSelectedUsersChange(selectedUsers.filter((u) => u.id !== userId));
  };

  return (
    <View className="gap-2">
      {options.map((option) => {
        const isActive = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => handleSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            className={`flex-row items-center gap-3 rounded-2xl border p-3 cursor-pointer ${
              isActive
                ? "border-brand bg-brand-tint/40"
                : "border-gray-200 dark:border-dk-border"
            }`}
          >
            <View className="h-9 w-9 items-center justify-center rounded-full bg-card dark:bg-dk-card">
              <Text className="text-base">{option.emoji}</Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-geist-medium text-sm text-ink dark:text-dk-text">
                {t(option.labelKey)}
              </Text>
              <Text className="mt-0.5 font-geist text-xs text-gray-500 dark:text-dk-muted">
                {t(option.descriptionKey)}
              </Text>
              {option.value === "Specific People" && isActive ? (
                <UserSearchInput
                  selectedUsers={selectedUsers}
                  onAddUser={handleAddUser}
                  onRemoveUser={handleRemoveUser}
                />
              ) : null}
            </View>
            <RadioButton selected={isActive} />
          </Pressable>
        );
      })}
    </View>
  );
}
