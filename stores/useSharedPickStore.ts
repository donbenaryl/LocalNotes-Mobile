import { create } from 'zustand';

interface SharedPickStore {
  pickId: string | null;
  open: (pickId: string) => void;
  close: () => void;
}

export const useSharedPickStore = create<SharedPickStore>((set) => ({
  pickId: null,
  open: (pickId) => set({ pickId }),
  close: () => set({ pickId: null }),
}));
