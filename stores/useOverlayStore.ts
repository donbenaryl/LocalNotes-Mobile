import { create } from 'zustand';
import type { ShareToUsersTarget } from '@/components/ui/ShareToUsersSheet';
import type { ShareInfo } from '@/components/ui/UserSearchInput';
import type { ReportUserSheetProps } from '@/components/PageComponents/Safety/ReportUserSheet';
import type { ListItemDAO, ListItemPublic } from '@/http/list-api/types';
import type { ViewOrigin } from '@/http/types';
import type { ScreenRect } from '@/types/layout';

export interface ShareOverlayPayload {
  target: ShareToUsersTarget | null;
  shareInfo?: ShareInfo | null;
}

export type ReportOverlayPayload = Pick<
  ReportUserSheetProps,
  'userId' | 'displayName' | 'contentType' | 'contentId' | 'onReported'
>;

export interface ConfirmDeleteOverlayPayload {
  title?: string;
  message?: string;
  confirmLabel?: string;
  /** Resolve when done; the sheet shows a loading state until then. */
  onConfirm: () => Promise<void> | void;
}

export interface PickDetailOverlayPayload {
  data: ListItemPublic;
  viewOrigin?: ViewOrigin;
}

export interface CommentsOverlayPayload {
  list: ListItemDAO;
  originRect?: ScreenRect | null;
  onCommentCountChange?: (count: number) => void;
}

export interface PickEditOverlayPayload {
  pick: ListItemPublic;
  onUpdated?: () => void;
}

export interface OverlayPayloads {
  share: ShareOverlayPayload;
  report: ReportOverlayPayload;
  confirmDelete: ConfirmDeleteOverlayPayload;
  pickDetail: PickDetailOverlayPayload;
  comments: CommentsOverlayPayload;
  pickEdit: PickEditOverlayPayload;
}

export type OverlayKind = keyof OverlayPayloads;

interface OverlaySlot<K extends OverlayKind> {
  visible: boolean;
  /** Kept after close so the sheet can finish its exit animation. */
  payload: OverlayPayloads[K] | null;
  /** True once opened; the host mounts a sheet lazily, then keeps it mounted. */
  everOpened: boolean;
}

type OverlayState = { [K in OverlayKind]: OverlaySlot<K> };

interface OverlayStore extends OverlayState {
  open: <K extends OverlayKind>(kind: K, payload: OverlayPayloads[K]) => void;
  close: (kind: OverlayKind) => void;
}

const emptySlot = { visible: false, payload: null, everOpened: false };

export const useOverlayStore = create<OverlayStore>((set) => ({
  share: emptySlot,
  report: emptySlot,
  confirmDelete: emptySlot,
  pickDetail: emptySlot,
  comments: emptySlot,
  pickEdit: emptySlot,
  open: (kind, payload) =>
    set({ [kind]: { visible: true, payload, everOpened: true } } as Partial<OverlayStore>),
  close: (kind) =>
    set((state) => ({
      [kind]: { ...state[kind], visible: false },
    }) as Partial<OverlayStore>),
}));

/** Stable openers for cards; subscribing to this never re-renders on overlay changes. */
export const overlays = {
  openShare: (payload: ShareOverlayPayload) =>
    useOverlayStore.getState().open('share', payload),
  openReport: (payload: ReportOverlayPayload) =>
    useOverlayStore.getState().open('report', payload),
  confirmDelete: (payload: ConfirmDeleteOverlayPayload) =>
    useOverlayStore.getState().open('confirmDelete', payload),
  openPickDetail: (payload: PickDetailOverlayPayload) =>
    useOverlayStore.getState().open('pickDetail', payload),
  openComments: (payload: CommentsOverlayPayload) =>
    useOverlayStore.getState().open('comments', payload),
  openPickEdit: (payload: PickEditOverlayPayload) =>
    useOverlayStore.getState().open('pickEdit', payload),
};
