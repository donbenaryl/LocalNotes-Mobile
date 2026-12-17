import { useState } from "react";
import { Share } from "react-native";
import { useTranslation } from "react-i18next";
import { Edit, FolderInput, Lock, Share2, Trash2 } from "lucide-react-native";
import { CardOptionsMenu, type CardOptionsMenuItem } from "@/components/ui/CardOptionsMenu";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { toast } from "@/components/ui/Toast";
import { getWebAppUrl } from "@/http/environment.config";
import collectionService from "@/http/collection-api/collection.service";
import { useCollectionMutations } from "@/hooks/useCollectionMutations";
import { buildCollectionShareUrl, canShareCollection } from "@/utils/collectionMenu";
import type { CollectionDAO, CollectionPrivacy } from "@/http/collection-api/types";
import { CollectionPickerSheet } from "./CollectionPickerSheet";
import { CollectionPrivacyModal } from "./CollectionPrivacyModal";
import { RenameCollectionModal } from "./RenameCollectionModal";

type ActiveModal = "rename" | "privacy" | "move" | "delete" | null;

interface CollectionMenuProps {
  collection: CollectionDAO;
  /** Called after a successful delete so the screen can leave. */
  onDeleted: () => void;
}

/** Owner menu for a collection: Rename, Privacy, Share (public only), Move, Delete. */
export function CollectionMenu({ collection, onDeleted }: CollectionMenuProps) {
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

  const handleShare = async () => {
    const response = await collectionService.shareCollection(collection.id);
    const path = response.data?.data?.path;
    if (response.error || !path) {
      toast.error(response.error?.message ?? t("collections.errors.share"));
      return;
    }
    const url = buildCollectionShareUrl(getWebAppUrl(), path);
    await Share.share({ message: t("collections.share.message", { name: collection.name, url }) }).catch(
      () => undefined,
    );
  };

  const handleRename = async (name: string) => {
    try {
      await updateCollection.mutateAsync({ id: collection.id, name });
      close();
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.update")));
    }
  };

  const handlePrivacy = async (privacy: CollectionPrivacy, sharedWith: string[]) => {
    try {
      await updateCollection.mutateAsync({
        id: collection.id,
        privacy,
        ...(privacy === "Specific People" ? { shared_with: sharedWith } : {}),
      });
      close();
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
      onDeleted();
    } catch (error) {
      toast.error(errorMessage(error, t("collections.errors.delete")));
    }
  };

  // CardOptionsMenu freezes `items` when the menu opens, so rebuilding per render is cheap.
  const items = ((): CardOptionsMenuItem[] => {
    const list: CardOptionsMenuItem[] = [
      { kind: "action", key: "rename", label: t("collections.menu.rename"), icon: Edit, onPress: () => open("rename") },
      { kind: "action", key: "privacy", label: t("collections.menu.privacy"), icon: Lock, onPress: () => open("privacy") },
    ];
    if (canShareCollection(collection)) {
      list.push({
        kind: "action",
        key: "share",
        label: t("collections.menu.share"),
        icon: Share2,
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

  return (
    <>
      <CardOptionsMenu items={items} accessibilityLabel={t("collections.menu.open")} />
      <RenameCollectionModal
        key={`rename-${openCount}`}
        visible={modal === "rename"}
        initialName={collection.name}
        isSaving={updateCollection.isPending}
        onClose={close}
        onSave={(name) => void handleRename(name)}
      />
      <CollectionPrivacyModal
        key={`privacy-${openCount}`}
        visible={modal === "privacy"}
        privacy={collection.privacy}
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
}
