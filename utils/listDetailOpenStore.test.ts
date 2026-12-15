import { useListDetailOpenStore } from '@/stores/useListDetailOpenStore';

describe('useListDetailOpenStore', () => {
  beforeEach(() => useListDetailOpenStore.setState({ count: 0 }));

  it('counts overlapping instances', () => {
    const { push, pop } = useListDetailOpenStore.getState();
    push();
    push();
    expect(useListDetailOpenStore.getState().count).toBe(2);
    pop();
    expect(useListDetailOpenStore.getState().count).toBe(1);
  });

  it('never goes negative', () => {
    useListDetailOpenStore.getState().pop();
    expect(useListDetailOpenStore.getState().count).toBe(0);
  });
});
