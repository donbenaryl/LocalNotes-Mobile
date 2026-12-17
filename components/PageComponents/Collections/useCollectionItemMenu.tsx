import { useMemo, useState } from "react";
import { FolderInput, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import type { CardOptionsMenuItem } from "@/components/ui/CardOptionsMenu";
import { toast } from "@/components/ui/Toast";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import type { CollectionDAO } from "@/http/collection-api/types";
import { overlays } from "@/stores/useOverlayStore";
import { CollectionPickerSheet } from "./CollectionPickerSheet";

interface UseCollectionItemMenuArgs {
  /** The collection currently open (source of remove/move). */
  collectionId: string;
  /** `CollectionItem` row id (not the target id). */
  entryId: string;
  canManage: boolean;
}

/** Move / Remove-from-collection menu items plus the picker sheet that Move opens. */
export function useCollectionItemMenu({
  collectionId,
  entryId,
  canManage,
}: UseCollectionItemMenuArgs) {
  const { t } = useTranslation();
  const { removeItem, moveItem } = useCollectionMutations();
  const [moving, setMoving] = useState(false);

  const menuItems = useMemo((): CardOptionsMenuItem[] | undefined => {
    if (!canManage) return undefined;

    const confirmRemove = async () => {
      try {
        await removeItem.mutateAsync({ collectionId, collectionItemId: entryId });
        toast.success(t("collections.item.removed"));
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : t("collections.errors.removeItem"),
        );
      }
    };

    return [
      {
        kind: "action",
        key: "collection-move",
        label: t("collections.item.move"),
        icon: FolderInput,
        onPress: () => setMoving(true),
      },
      {
        kind: "action",
        key: "collection-remove",
        label: t("collections.item.remove"),
        icon: X,
        variant: "destructive",
        onPress: () =>
          overlays.confirmDelete({
            title: t("collections.item.removeTitle"),
            message: t("collections.item.removeMessage"),
            confirmLabel: t("collections.item.removeConfirm"),
            onConfirm: confirmRemove,
          }),
      },
    ];
  }, [canManage, collectionId, entryId, removeItem, t]);

  const handleMove = async (target: CollectionDAO | null) => {
    if (!target) return;
    try {
      await moveItem.mutateAsync({ collectionId, item_id: entryId, destination: target.id });
      setMoving(false);
      toast.success(t("collections.move.moved", { name: target.name }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("collections.errors.moveItem"));
    }
  };

  const pickerSheet = canManage ? (
    <CollectionPickerSheet
      visible={moving}
      title={t("collections.move.itemTitle")}
      currentParentId={collectionId}
      onClose={() => setMoving(false)}
      onSelect={(target) => void handleMove(target)}
    />
  ) : null;

  return { menuItems, pickerSheet };
}
