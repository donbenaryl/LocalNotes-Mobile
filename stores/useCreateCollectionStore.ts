import { create } from "zustand";
import type { CollectionItemType } from "@/http/collection-api/types";

/** Context the create-collection sheet opens with. All fields are optional. */
export interface CreateCollectionRequest {
  /** With `itemId`: also file this item into the new collection (one call). */
  itemType?: CollectionItemType;
  itemId?: string;
  /** Create the collection inside this parent (display name shown in the sheet). */
  parentId?: string;
  parentName?: string;
}

interface CreateCollectionStore {
  /** Open request; null when the sheet is closed. */
  request: CreateCollectionRequest | null;
  open: (request?: CreateCollectionRequest) => void;
  close: () => void;
}

export const useCreateCollectionStore = create<CreateCollectionStore>((set) => ({
  request: null,
  open: (request = {}) => set({ request }),
  close: () => set({ request: null }),
}));
