import { create } from 'zustand';
import type { ListItemDAO } from '@/http/list-api/types';
import type { ViewOrigin } from '@/http/types';

interface ListDetailModalStore {
  listId: string | null;
  viewOrigin: ViewOrigin | null;
  /** Seeds the detail cache so the first open can paint without a skeleton. */
  initialList: ListItemDAO | null;
  open: (listId: string, origin?: ViewOrigin, initialList?: ListItemDAO | null) => void;
  close: () => void;
}

export const useListDetailModalStore = create<ListDetailModalStore>((set) => ({
  listId: null,
  viewOrigin: null,
  initialList: null,
  open: (listId, origin, initialList) =>
    set({ listId, viewOrigin: origin ?? null, initialList: initialList ?? null }),
  close: () => set({ listId: null, viewOrigin: null, initialList: null }),
}));
