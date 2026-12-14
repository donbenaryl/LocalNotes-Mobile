import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FollowCircleButton,
  type FollowCircleButtonSize,
} from "@/components/PageComponents/Profile/FollowCircleButton";
import { UnfollowConfirmSheet } from "@/components/PageComponents/Profile/UnfollowConfirmSheet";
import { useUserFollow } from "@/hooks/useUserFollow";
import { resolveFollowButtonPressIntent } from "@/utils/followButtonPress";

interface FollowButtonProps {
  userId: string;
  initialIsFollowed: boolean;
  displayName: string;
  isFollowed?: boolean;
  onToggle?: () => void | Promise<void>;
  loading?: boolean;
  /** Defaults to `"sm"` for dense list/card rows. ProfileInfo uses FollowCircleButton at `"md"`. */
  buttonSize?: FollowCircleButtonSize;
}

export function FollowButton({
  userId,
  initialIsFollowed,
  displayName,
  isFollowed: controlledIsFollowed,
  onToggle,
  loading: controlledLoading,
  buttonSize = "sm",
}: FollowButtonProps) {
  const { t } = useTranslation();
  const [confirmUnfollowOpen, setConfirmUnfollowOpen] = useState(false);
  const isControlled = controlledIsFollowed !== undefined;
  const {
    isFollowed: internalIsFollowed,
    isLoading: internalLoading,
    toggle,
  } = useUserFollow(userId, initialIsFollowed);

  const isFollowed = isControlled ? controlledIsFollowed : internalIsFollowed;
  const loading = controlledLoading ?? internalLoading;

  const runToggle = async () => {
    if (onToggle) {
      await onToggle();
      return;
    }
    await toggle();
  };

  const handlePress = () => {
    const intent = resolveFollowButtonPressIntent(isFollowed, loading);
    if (intent === "noop") return;
    if (intent === "confirm") {
      setConfirmUnfollowOpen(true);
      return;
    }
    void runToggle();
  };

  return (
    <>
      <FollowCircleButton
        isFollowed={isFollowed}
        isLoading={loading}
        onPress={handlePress}
        size={buttonSize}
        accessibilityLabel={
          isFollowed
            ? t("profile.info.unfollowA11y", { name: displayName })
            : t("profile.info.followA11y", { name: displayName })
        }
      />
      <UnfollowConfirmSheet
        visible={confirmUnfollowOpen}
        onClose={() => setConfirmUnfollowOpen(false)}
        displayName={displayName}
        isLoading={loading}
        onConfirm={() => {
          setConfirmUnfollowOpen(false);
          void runToggle();
        }}
      />
    </>
  );
}
