import { useCallback, useState } from "react";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { ShareToUsersSheet } from "@/components/ui/ShareToUsersSheet";
import { ListCommentsSheet } from "@/components/PageComponents/List/ListDetails/ListCommentsSheet";
import { PickDetailModal } from "@/components/PageComponents/Profile/PickDetailModal";
import { PickFormModal } from "@/components/PageComponents/Profile/PickFormModal";
import { ReportUserSheet } from "@/components/PageComponents/Safety/ReportUserSheet";
import { useListDetailModalStore } from "@/stores/useListDetailModalStore";
import { useOverlayStore } from "@/stores/useOverlayStore";
import { shouldRenderOverlayHost, type OverlayHostScope } from "@/utils/overlayHostScope";

const noop = () => {};

function ShareHost() {
  const slot = useOverlayStore((s) => s.share);
  const close = useCallback(() => useOverlayStore.getState().close("share"), []);
  if (!slot.everOpened || !slot.payload) return null;
  return (
    <ShareToUsersSheet
      visible={slot.visible}
      onClose={close}
      target={slot.payload.target}
      shareInfo={slot.payload.shareInfo}
    />
  );
}

function ReportHost() {
  const slot = useOverlayStore((s) => s.report);
  const close = useCallback(() => useOverlayStore.getState().close("report"), []);
  if (!slot.everOpened || !slot.payload) return null;
  return <ReportUserSheet visible={slot.visible} onClose={close} {...slot.payload} />;
}

function ConfirmDeleteHost() {
  const slot = useOverlayStore((s) => s.confirmDelete);
  const [isLoading, setIsLoading] = useState(false);
  const close = useCallback(
    () => useOverlayStore.getState().close("confirmDelete"),
    [],
  );
  const payload = slot.payload;
  const handleConfirm = useCallback(async () => {
    if (!payload) return;
    setIsLoading(true);
    try {
      await payload.onConfirm();
    } finally {
      setIsLoading(false);
      close();
    }
  }, [payload, close]);

  if (!slot.everOpened || !payload) return null;
  return (
    <ConfirmDeleteModal
      visible={slot.visible}
      onClose={close}
      onConfirm={() => void handleConfirm()}
      isLoading={isLoading}
      title={payload.title}
      message={payload.message}
      confirmLabel={payload.confirmLabel}
    />
  );
}

function PickDetailHost() {
  const slot = useOverlayStore((s) => s.pickDetail);
  const close = useCallback(
    () => useOverlayStore.getState().close("pickDetail"),
    [],
  );
  if (!slot.everOpened || !slot.payload) return null;
  return (
    <PickDetailModal
      visible={slot.visible}
      onClose={close}
      data={slot.payload.data}
      viewOrigin={slot.payload.viewOrigin}
    />
  );
}

function CommentsHost() {
  const slot = useOverlayStore((s) => s.comments);
  const close = useCallback(
    () => useOverlayStore.getState().close("comments"),
    [],
  );
  if (!slot.everOpened || !slot.payload) return null;
  return (
    <ListCommentsSheet
      visible={slot.visible}
      onClose={close}
      list={slot.payload.list}
      originRect={slot.payload.originRect}
      onCommentCountChange={slot.payload.onCommentCountChange}
    />
  );
}

function PickEditHost() {
  const slot = useOverlayStore((s) => s.pickEdit);
  const close = useCallback(
    () => useOverlayStore.getState().close("pickEdit"),
    [],
  );
  const payload = slot.payload;
  if (!slot.everOpened || !payload) return null;
  return (
    <PickFormModal
      visible={slot.visible}
      onClose={close}
      onCreated={noop}
      editingItem={payload.pick}
      onUpdated={() => {
        close();
        payload.onUpdated?.();
      }}
    />
  );
}

/**
 * One instance of every heavy card sheet for the whole app. Cards open them
 * through `overlays` instead of each mounting their own copy. Each sheet is
 * mounted on first use and then reused. While the list-detail sheet is open a
 * second host (scope="listDetail") renders inside it, because iOS can't present
 * a native modal over one that is already presented from a sibling tree.
 */
export function AppOverlayHost({ scope = "root" }: { scope?: OverlayHostScope }) {
  const listModalOpen = useListDetailModalStore((s) => Boolean(s.listId));
  if (!shouldRenderOverlayHost(scope, listModalOpen)) return null;
  return (
    <>
      <ShareHost />
      <ReportHost />
      <ConfirmDeleteHost />
      <PickDetailHost />
      <CommentsHost />
      <PickEditHost />
    </>
  );
}
