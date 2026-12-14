import { useListCreatedStore } from "@/stores/useListCreatedStore";
import type { ListItemDAO } from "@/http/list-api/types";

describe("useListCreatedStore", () => {
  afterEach(() => useListCreatedStore.getState().clearFocus());

  it("requests focus with the list and a growing token", () => {
    const list = { id: "l1" } as unknown as ListItemDAO;
    useListCreatedStore.getState().requestListsFocus(list);
    const first = useListCreatedStore.getState().focus;
    expect(first?.list).toBe(list);

    useListCreatedStore.getState().requestListsFocus(null);
    const second = useListCreatedStore.getState().focus;
    expect(second?.list).toBeNull();
    expect(second!.token).toBeGreaterThan(first!.token);
  });

  it("clears the focus", () => {
    useListCreatedStore.getState().requestListsFocus(null);
    useListCreatedStore.getState().clearFocus();
    expect(useListCreatedStore.getState().focus).toBeNull();
  });
});
