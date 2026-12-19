import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Edit, FolderInput, Lock, Send, Trash2 } from "lucide-react-native";
import type { CardOptionsMenuItem } from "@/components/ui/CardOptionsMenu";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { toast } from "@/components/ui/Toast";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import { useOpenCollectionShare } from "@/hooks/useOpenCollectionShare";
import { canShareCollection } from "@/utils/collectionMenu";
import type { CollectionDAO, CollectionPrivacy } from "@/http/collection-api/types";
import { CollectionPickerSheet } from "./CollectionPickerSheet";
import { CollectionPrivacyModal } from "./CollectionPrivacyModal";
import { EditCollectionModal, type EditCollectionValues } from "./EditCollectionModal";

type ActiveModal = "edit" | "privacy" | "move" | "delete" | null;

interface UseCollectionOwnerMenuArgs {
  /** Levels in this collection's subtree (detail `height`); bounds where it can be nested. */
  height?: number;
  /** Called after a successful delete so the screen can leave. */
  onDeleted?: () => void;
  /** Omit the Share item (the detail header has its own share button). */
  hideShare?: boolean;
}

/**
 * Owner actions for a collection: Edit, Privacy, Share (public only), Move, Delete, plus the
 * modals/sheets they open. Render `modals` next to the menu that shows `items`.
 */
export function useCollectionOwnerMenu(
  collection: CollectionDAO,
  { height = 1, onDeleted, hideShare = false }: UseCollectionOwnerMenuArgs = {},
) {
  const { t } = useTranslation();
  const { updateCollection, deleteCollection, moveCollection } = useCollectionMutations();
  const [modal, setModal] = useState<ActiveModal>(null);
  // Bumped on each open so the form modals start from the current values, not a stale draft.
  const [openCount, setOpenCount] = useState(0);
  const close = () => setModal(null);
  const open = (next: Exclude<ActiveModal, null>) => {
    setOpenCount((n) => n + 1);
    setModal(next);
  };

  const errorMessage = (error: unknown, fallback: string) =>
    error instanceof Error && error.message ? error.message : fallback;

  const handleShare = useOpenCollectionShare(collection);

  const handleEdit = async ({ name, description }: EditCollectionValues) => {
    try {
      await updateCollection.mutateAsync({ id: collection.id, name, description });
      close();
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.update")));
    }
  };

  const handlePrivacy = async (privacy: CollectionPrivacy, sharedWith: string[]) => {
    // Close right away: the mutation patches the caches optimistically (and rolls back on
    // error), so the privacy chip reflects the change immediately instead of after the request.
    close();
    try {
      await updateCollection.mutateAsync({
        id: collection.id,
        privacy,
        ...(privacy === "Specific People" ? { shared_with: sharedWith } : {}),
      });
      toast.success(t("collections.privacy.updated"));
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.update")));
    }
  };

  const handleMove = async (target: CollectionDAO | null) => {
    try {
      await moveCollection.mutateAsync({ id: collection.id, parent: target?.id ?? null });
      close();
      toast.success(
        t("collections.move.moved", { name: target?.name ?? t("collections.move.topLevel") }),
      );
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.moveCollection")));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCollection.mutateAsync(collection.id);
      close();
      toast.success(t("collections.delete.deleted"));
      onDeleted?.();
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.delete")));
    }
  };

  // CardOptionsMenu freezes `items` when the menu opens, so rebuilding per render is cheap.
  const items = ((): CardOptionsMenuItem[] => {
    const list: CardOptionsMenuItem[] = [
      { kind: "action", key: "edit", label: t("collections.menu.edit"), icon: Edit, onPress: () => open("edit") },
      { kind: "action", key: "privacy", label: t("collections.menu.privacy"), icon: Lock, onPress: () => open("privacy") },
    ];
    if (!hideShare && canShareCollection(collection)) {
      list.push({
        kind: "action",
        key: "share",
        label: t("collections.menu.share"),
        icon: Send,
        onPress: handleShare,
      });
    }
    list.push(
      { kind: "action", key: "move", label: t("collections.menu.move"), icon: FolderInput, onPress: () => open("move") },
      {
        kind: "action",
        key: "delete",
        label: t("collections.menu.delete"),
        icon: Trash2,
        variant: "destructive",
        onPress: () => open("delete"),
      },
    );
    return list;
  })();

  const modals = (
    <>
      <EditCollectionModal
        key={`edit-${openCount}`}
        visible={modal === "edit"}
        initialName={collection.name}
        initialDescription={collection.description ?? ""}
        isSaving={updateCollection.isPending}
        onClose={close}
        onSave={(values) => void handleEdit(values)}
      />
      <CollectionPrivacyModal
        key={`privacy-${openCount}`}
        visible={modal === "privacy"}
        privacy={collection.privacy}
        sharedWith={collection.shared_with ?? []}
        isSaving={updateCollection.isPending}
        onClose={close}
        onSave={(privacy, sharedWith) => void handlePrivacy(privacy, sharedWith)}
      />
      <CollectionPickerSheet
        visible={modal === "move"}
        title={t("collections.move.title")}
        excludeId={collection.id}
        currentParentId={collection.parent_id}
        allowTopLevel
        subtreeHeight={height}
        onClose={close}
        onSelect={(target) => void handleMove(target)}
      />
      <ConfirmDeleteModal
        visible={modal === "delete"}
        onClose={close}
        onConfirm={() => void handleDelete()}
        isLoading={deleteCollection.isPending}
        title={t("collections.delete.title")}
        message={t("collections.delete.message", { name: collection.name })}
        confirmLabel={t("collections.delete.confirm")}
      />
    </>
  );

  return { items, modals, openPrivacy: () => open("privacy") };
}
