import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { type ViewInstance,
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Edit,
  MoreVertical,
  Pin,
  Trash2,
  type LucideIcon,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { brandColor } from "@/constants/colors";

interface CardOptionsMenuActionItem {
  kind: "action";
  key: string;
  label: string;
  icon?: LucideIcon;
  renderIcon?: (color: string) => ReactNode;
  onPress: () => void | Promise<void>;
  variant?: "default" | "brand" | "destructive";
}

interface CardOptionsMenuCustomItem {
  kind: "custom";
  key: string;
  render: () => ReactNode;
}

export type CardOptionsMenuItem =
  | CardOptionsMenuActionItem
  | CardOptionsMenuCustomItem;

interface CardOptionsMenuProps {
  items?: CardOptionsMenuItem[];
  onEdit?: () => void;
  onDelete?: () => void;
  onPin?: () => void;
  pinIcon?: LucideIcon;
  isDeleting?: boolean;
  iconOrientation?: "horizontal" | "vertical";
  accessibilityLabel?: string;
}

interface ButtonLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function CardOptionsMenu({
  items,
  onEdit,
  onDelete,
  onPin,
  pinIcon: PinIcon = Pin,
  isDeleting = false,
  iconOrientation = "horizontal",
  accessibilityLabel,
}: CardOptionsMenuProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const { width: screenWidth } = useWindowDimensions();

  const [visible, setVisible] = useState(false);
  const [buttonLayout, setButtonLayout] = useState<ButtonLayout | null>(null);
  const [menuItems, setMenuItems] = useState<CardOptionsMenuItem[] | undefined>(
    items,
  );
  const triggerRef = useRef<ViewInstance>(null);
  const actionLockRef = useRef(false);

  const open = () => {
    // Freeze items at open so later parent state updates don't remount rows mid-press.
    setMenuItems(items);
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setButtonLayout({ x, y, width, height });
      setVisible(true);
    });
  };

  const close = () => {
    setVisible(false);
    actionLockRef.current = false;
  };

  const handleEdit = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    close();
    onEdit?.();
  };

  const handleDelete = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    close();
    onDelete?.();
  };

  const handlePin = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    close();
    onPin?.();
  };

  const isDark = colorScheme === "dark";
  const iconColorDefault = brandColor(isDark);
  const iconColorBrand = brandColor(isDark);
  const iconColorDestructive = "#EF4444";
  const triggerIconColor = isDark ? "#FFFFFF" : "#6B7280";
  const hasCustomItems = Boolean(menuItems?.length);

  const dropdownTop = buttonLayout
    ? buttonLayout.y + buttonLayout.height - 6
    : 0;
  const dropdownRight = buttonLayout
    ? screenWidth - buttonLayout.x - buttonLayout.width
    : 0;

  const handleActionItemPress = (item: CardOptionsMenuActionItem) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    const action = item.onPress;
    setVisible(false);
    // Defer so the modal fully dismisses before the action runs — avoids
    // ghost presses landing on other menu rows or content underneath.
    setTimeout(() => {
      void Promise.resolve(action()).finally(() => {
        actionLockRef.current = false;
      });
    }, 0);
  };

  const getActionStyles = (
    variant: CardOptionsMenuActionItem["variant"] = "default",
  ) => {
    if (variant === "brand") {
      return {
        pressable:
          "flex-row items-center gap-3 px-4 py-3 active:bg-gray-50 dark:active:bg-dk-elevated",
        text: "font-geist text-sm text-brand dark:text-dk-text",
        iconColor: iconColorBrand,
      };
    }

    if (variant === "destructive") {
      return {
        pressable:
          "flex-row items-center gap-3 px-4 py-3 active:bg-red-50 dark:active:bg-red-950",
        text: "font-geist text-sm text-red-500",
        iconColor: iconColorDestructive,
      };
    }

    return {
      pressable:
        "flex-row items-center gap-3 px-4 py-3 active:bg-gray-50 dark:active:bg-dk-elevated",
      text: "font-geist text-sm text-ink dark:text-dk-text",
      iconColor: iconColorDefault,
    };
  };

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <Pressable
          onPress={open}
          disabled={isDeleting}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          className="cursor-pointer rounded-full p-1"
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#9CA3AF" />
          ) : iconOrientation === "vertical" ? (
            <MoreVertical size={20} color={triggerIconColor} />
          ) : (
            <MoreVertical size={20} color={triggerIconColor} />
          )}
        </Pressable>
      </View>

      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
      >
        <View className="flex-1">
          <Pressable className="absolute inset-0" onPress={close} />

          {buttonLayout ? (
            <View
              className={`absolute ${hasCustomItems ? "min-w-48" : "min-w-44"} w-auto overflow-hidden rounded-xl border border-gray-200 bg-card py-2 dark:border-dk-border dark:bg-dk-card`}
              style={{
                top: dropdownTop,
                right: dropdownRight,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.12,
                shadowRadius: 12,
                elevation: 8,
              }}
            >
              {menuItems?.length
                ? menuItems.map((item) => {
                    if (item.kind === "custom") {
                      return <View key={item.key}>{item.render()}</View>;
                    }

                    const styles = getActionStyles(item.variant);
                    const Icon = item.icon;

                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => handleActionItemPress(item)}
                        accessibilityRole="button"
                        className={styles.pressable}
                      >
                        {item.renderIcon
                          ? item.renderIcon(styles.iconColor)
                          : null}
                        {item.renderIcon ? null : Icon ? (
                          <Icon size={15} color={styles.iconColor} />
                        ) : null}
                        <Text className={styles.text}>{item.label}</Text>
                      </Pressable>
                    );
                  })
                : (
                  <>
                    {onEdit ? (
                      <Pressable
                        onPress={handleEdit}
                        accessibilityRole="button"
                        className="flex-row items-center gap-3 px-4 py-3 active:bg-gray-50 dark:active:bg-dk-elevated"
                      >
                        <Edit size={15} color={iconColorDefault} />
                        <Text className="font-geist text-sm text-ink dark:text-dk-text">
                          {t("profile.lists.edit")}
                        </Text>
                      </Pressable>
                    ) : null}

                    {onPin ? (
                      <Pressable
                        onPress={handlePin}
                        accessibilityRole="button"
                        className="flex-row items-center gap-3 px-4 py-3 active:bg-gray-50 dark:active:bg-dk-elevated"
                      >
                        <PinIcon size={15} color={iconColorBrand} />
                        <Text className="font-geist text-sm text-brand dark:text-dk-text">
                          {t("profile.lists.pin")}
                        </Text>
                      </Pressable>
                    ) : null}

                    {onDelete ? (
                      <Pressable
                        onPress={handleDelete}
                        accessibilityRole="button"
                        className="flex-row items-center gap-3 px-4 py-3 active:bg-red-50 dark:active:bg-red-950"
                      >
                        <Trash2 size={15} color={iconColorDestructive} />
                        <Text className="font-geist text-sm text-red-500">
                          {t("profile.lists.delete")}
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                )}
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}
