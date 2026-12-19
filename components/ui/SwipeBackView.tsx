import { useMemo, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import {
  SWIPE_BACK_ACTIVE_OFFSET_X,
  SWIPE_BACK_EDGE_WIDTH,
  SWIPE_BACK_FAIL_OFFSET_Y,
  shouldCommitSwipeBack,
} from "@/utils/swipeBack";

interface SwipeBackViewProps {
  onBack: () => void;
  enabled?: boolean;
  children: ReactNode;
}

/**
 * Right swipe calls `onBack`. Android has no native back swipe, so the whole area is
 * swipeable; iOS starts from the left edge only, like the native stack gesture.
 */
export function SwipeBackView({ onBack, enabled = true, children }: SwipeBackViewProps) {
  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(enabled)
      .activeOffsetX(SWIPE_BACK_ACTIVE_OFFSET_X)
      .failOffsetX(-SWIPE_BACK_ACTIVE_OFFSET_X)
      .failOffsetY([-SWIPE_BACK_FAIL_OFFSET_Y, SWIPE_BACK_FAIL_OFFSET_Y])
      .onEnd((event) => {
        "worklet";
        if (shouldCommitSwipeBack(event.translationX, event.velocityX)) {
          runOnJS(onBack)();
        }
      });
    return Platform.OS === "ios"
      ? pan.hitSlop({ left: 0, width: SWIPE_BACK_EDGE_WIDTH })
      : pan;
  }, [enabled, onBack]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.fill} collapsable={false}>
        {children}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
