import { create } from "zustand";
import type { CollectionItemType } from "@/http/collection-api/types";

/** The saved item the "Save to collection" sheet is acting on. */
export interface PendingCollectionItem {
  type: CollectionItemType;
  /** Target id (pick = list item id, list id, business id), as the backend expects. */
  id: string;
  /** Display-only preview for the sheet header; never sent to the API. */
  preview?: { title?: string | null; imageUrl?: string | null };
}

interface SaveToCollectionStore {
  /** Item awaiting a collection choice; null when the sheet is closed. */
  pending: PendingCollectionItem | null;
  /** Open the sheet for an item (the toast action calls this from anywhere). */
  open: (item: PendingCollectionItem) => void;
  close: () => void;
}

export const useSaveToCollectionStore = create<SaveToCollectionStore>((set) => ({
  pending: null,
  open: (item) => set({ pending: item }),
  close: () => set({ pending: null }),
}));
