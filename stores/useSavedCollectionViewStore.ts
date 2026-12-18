import { create } from "zustand";

interface SavedCollectionViewStore {
  /** Collection shown in place inside Saved > Collections; null shows the grid. */
  collectionId: string | null;
  open: (collectionId: string) => void;
  close: () => void;
}

/** UI state only: which collection the Saved tab is drilled into (data stays in TanStack Query). */
export const useSavedCollectionViewStore = create<SavedCollectionViewStore>((set) => ({
  collectionId: null,
  open: (collectionId) => set({ collectionId }),
  close: () => set({ collectionId: null }),
}));
