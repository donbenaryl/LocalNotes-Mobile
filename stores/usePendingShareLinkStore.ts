import { create } from 'zustand';
import type { ShareLinkTarget } from '@/utils/shareLinkRouting';

interface PendingShareLinkStore {
  /** Share link received while signed out; opened once after sign-in / unlock. */
  pending: ShareLinkTarget | null;
  /** Original URL, kept for the "open on web" fallback. */
  originalUrl: string | null;
  set: (target: ShareLinkTarget, originalUrl: string) => void;
  take: () => ShareLinkTarget | null;
}

export const usePendingShareLinkStore = create<PendingShareLinkStore>((set, get) => ({
  pending: null,
  originalUrl: null,
  set: (pending, originalUrl) => set({ pending, originalUrl }),
  take: () => {
    const { pending } = get();
    set({ pending: null, originalUrl: null });
    return pending;
  },
}));
