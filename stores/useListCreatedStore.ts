import { create } from 'zustand';
import type { ListItemDAO } from '@/http/list-api/types';

/**
 * Request for Home to show Discover › Lists. `list` is the freshly published
 * list in card shape (null when it could not be fetched; Home still switches).
 */
export interface ListsFocus {
  list: ListItemDAO | null;
  /** Increments per request so a mounted HomeTab can tell a new request apart. */
  token: number;
}

interface ListCreatedStore {
  /**
   * Request for Home to show Lists. Kept (not consumed) so a HomeTab that mounts
   * after publishing still sees it; cleared on refresh or a manual tab switch.
   */
  focus: ListsFocus | null;
  requestListsFocus: (list: ListItemDAO | null) => void;
  clearFocus: () => void;
}

export const useListCreatedStore = create<ListCreatedStore>((set) => ({
  focus: null,
  requestListsFocus: (list) =>
    set((state) => ({ focus: { list, token: (state.focus?.token ?? 0) + 1 } })),
  clearFocus: () => set({ focus: null }),
}));
