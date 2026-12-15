import { create } from 'zustand';

/** Counts mounted-and-visible ListDetailModal instances, whoever owns them. */
interface ListDetailOpenStore {
  count: number;
  push: () => void;
  pop: () => void;
}

export const useListDetailOpenStore = create<ListDetailOpenStore>((set) => ({
  count: 0,
  push: () => set((state) => ({ count: state.count + 1 })),
  pop: () => set((state) => ({ count: Math.max(0, state.count - 1) })),
}));
