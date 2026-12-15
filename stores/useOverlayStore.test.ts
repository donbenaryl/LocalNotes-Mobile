import { overlays, useOverlayStore } from './useOverlayStore';

const reset = () =>
  useOverlayStore.setState({
    share: { visible: false, payload: null, everOpened: false },
    report: { visible: false, payload: null, everOpened: false },
    confirmDelete: { visible: false, payload: null, everOpened: false },
    pickDetail: { visible: false, payload: null, everOpened: false },
    comments: { visible: false, payload: null, everOpened: false },
    pickEdit: { visible: false, payload: null, everOpened: false },
  });

describe('useOverlayStore', () => {
  beforeEach(reset);

  it('opens only the requested overlay', () => {
    overlays.openShare({ target: { kind: 'list', listId: 'a' } });
    const state = useOverlayStore.getState();
    expect(state.share.visible).toBe(true);
    expect(state.share.everOpened).toBe(true);
    expect(state.report.visible).toBe(false);
    expect(state.report.everOpened).toBe(false);
  });

  it('keeps the payload and mounted flag after close', () => {
    overlays.openShare({ target: { kind: 'list', listId: 'a' } });
    useOverlayStore.getState().close('share');
    const { share } = useOverlayStore.getState();
    expect(share.visible).toBe(false);
    expect(share.everOpened).toBe(true);
    expect(share.payload?.target).toEqual({ kind: 'list', listId: 'a' });
  });

  it('replaces the payload on a second open and keeps callbacks', () => {
    const onConfirm = jest.fn();
    overlays.confirmDelete({ onConfirm });
    overlays.confirmDelete({ title: 'Second', onConfirm });
    const { confirmDelete } = useOverlayStore.getState();
    expect(confirmDelete.payload?.title).toBe('Second');
    expect(confirmDelete.payload?.onConfirm).toBe(onConfirm);
  });
});
