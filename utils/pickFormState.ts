export interface PickSaveState {
  name: string;
  categoryCount: number;
  branchSelectionMissing: boolean;
  loading: boolean;
  isSubmitting: boolean;
  /** A picked video is still being compressed / prepared on the phone. */
  isVideoPreparing: boolean;
}

export function isPickSaveDisabled(state: PickSaveState): boolean {
  return (
    !state.name.trim() ||
    state.categoryCount === 0 ||
    state.branchSelectionMissing ||
    state.loading ||
    state.isSubmitting ||
    state.isVideoPreparing
  );
}
