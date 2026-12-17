import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View, useWindowDimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { getFooterClearance } from "@/utils/footerClearance";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { LocationInput } from "@/components/ui/LocationInput";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { useToastStore } from "@/stores/useToastStore";
import { unwrapResult } from "@/utils/saveToast";
import accountService from "@/http/account-api/account.services";
import type { Location as GeoLocation } from "@/http/list-api/types";

/** Cap for the content-sized sheet (Modal also clamps it to the space above the keyboard). */
const SHEET_MAX_HEIGHT_RATIO = 0.92;

interface HomeLocationFormModalProps {
  visible: boolean;
  onClose: () => void;
  initialLocation: GeoLocation | null;
  /** Called with the saved location on success, so the caller can sync its own state without waiting for a refetch. */
  onSaved?: (location: GeoLocation) => void;
}

export function HomeLocationFormModal({
  visible,
  onClose,
  initialLocation,
  onSaved,
}: HomeLocationFormModalProps) {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardVisible = useKeyboardState((s) => s.isVisible);
  const footerClearance = getFooterClearance(insets.bottom);
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);

  // Local draft, discarded on Cancel — LocationInput reports every change live,
  // so this is what makes Cancel actually revert an in-progress edit.
  const [pendingLocation, setPendingLocation] = useState<GeoLocation | null>(
    initialLocation,
  );

  // Re-seed the draft when the modal opens or the saved location changes.
  const [seed, setSeed] = useState({ visible, initialLocation });
  if (seed.visible !== visible || seed.initialLocation !== initialLocation) {
    setSeed({ visible, initialLocation });
    if (visible) setPendingLocation(initialLocation);
  }

  const { mutate: saveLocation, isPending: isSaving } = useMutation({
    mutationFn: async () => {
      if (!pendingLocation) throw new Error(t("saveToasts.homeAddressMissing"));
      const res = await accountService.updateAccount({
        location: pendingLocation,
      });
      unwrapResult(res, t("saveToasts.homeAddressError"));
      return res.data?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      showToast({ type: "success", message: t("saveToasts.homeAddressSaved") });
      if (pendingLocation) onSaved?.(pendingLocation);
      onClose();
    },
    onError: (err: unknown) => {
      showToast({
        type: "error",
        message:
          err instanceof Error && err.message
            ? err.message
            : t("saveToasts.homeAddressError"),
      });
    },
  });

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="Set your home address"
      sheetMaxHeightRatio={SHEET_MAX_HEIGHT_RATIO}
      avoidKeyboard={false}
      footer={
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <LocalNotesButton
              label="Cancel"
              onPress={onClose}
              variant="light"
              disabled={isSaving}
            />
          </View>
          <View className="flex-1">
            <LocalNotesButton
              label={isSaving ? "Saving…" : "Save"}
              onPress={() => saveLocation()}
              variant="dark"
              disabled={!pendingLocation || isSaving}
              loading={isSaving}
            />
          </View>
        </View>
      }
    >
      {/* The sheet stays content-sized (never toggle Modal between fixed and content
          height: Reanimated keeps the stale `height`, leaving a gap when the keyboard
          hides). While the keyboard is up the body gets a large minHeight instead, so
          the sheet grows to the Modal's keyboard-clamped max and the body shrinks and
          scrolls. The footer is absolutely positioned over the body, hence the padding. */}
      <GestureHandlerRootView
        style={{
          width: "100%",
          flexShrink: 1,
          minHeight: keyboardVisible ? windowHeight * SHEET_MAX_HEIGHT_RATIO : 0,
        }}
      >
        <KeyboardAwareScrollView
          className="shrink"
          // Modal already lifts the sheet above the keyboard and clamps its height, so
          // the library's own scroll-into-view double-counts the keyboard and scrolls
          // every field off the top. Plain scrolling is enough here.
          enabled={false}
          showScrollToTop={false}
          contentContainerStyle={{ paddingBottom: footerClearance }}
        >
          <LocationInput
            inModal
            showAddressFields
            initialLocation={pendingLocation}
            placeholder="Search your home city"
            onLocationSelected={setPendingLocation}
          />
        </KeyboardAwareScrollView>
      </GestureHandlerRootView>
    </Modal>
  );
}
