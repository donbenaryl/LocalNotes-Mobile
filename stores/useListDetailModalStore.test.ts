import { useListDetailModalStore } from './useListDetailModalStore';
import type { ListItemDAO } from '@/http/list-api/types';

describe('useListDetailModalStore', () => {
  afterEach(() => useListDetailModalStore.getState().close());

  it('stores and clears initialList', () => {
    const list = { id: 'l1' } as ListItemDAO;
    useListDetailModalStore.getState().open('l1', 'discovery', list);
    expect(useListDetailModalStore.getState().initialList).toBe(list);
    useListDetailModalStore.getState().close();
    expect(useListDetailModalStore.getState().initialList).toBeNull();
    expect(useListDetailModalStore.getState().listId).toBeNull();
  });

  it('defaults initialList to null', () => {
    useListDetailModalStore.getState().open('l2');
    expect(useListDetailModalStore.getState().initialList).toBeNull();
  });
});
