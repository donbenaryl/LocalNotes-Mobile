import { ACTION_TOAST_DURATION, useToastStore } from "@/stores/useToastStore";

describe("useToastStore", () => {
  afterEach(() => useToastStore.getState().clear());

  it("keeps the default duration for toasts without an action", () => {
    useToastStore.getState().show({ type: "success", message: "Saved" });
    expect(useToastStore.getState().toasts[0].duration).toBe(3500);
    expect(useToastStore.getState().toasts[0].action).toBeUndefined();
  });

  it("uses a longer default duration when an action is present", () => {
    const onPress = jest.fn();
    useToastStore.getState().show({
      type: "success",
      message: "Saved",
      action: { label: "Add to collection", onPress },
    });
    const [toast] = useToastStore.getState().toasts;
    expect(toast.duration).toBe(ACTION_TOAST_DURATION);
    expect(toast.action?.label).toBe("Add to collection");
  });

  it("respects an explicit duration over the action default", () => {
    useToastStore.getState().show({
      type: "success",
      message: "Saved",
      duration: 1000,
      action: { label: "x", onPress: jest.fn() },
    });
    expect(useToastStore.getState().toasts[0].duration).toBe(1000);
  });
});
