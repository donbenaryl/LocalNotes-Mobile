import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import {
  SectionPager,
  type SectionPagerPage,
} from '@/components/ui/SectionPager';
import { GuardedHeader } from '@/components/ui/layout/GuardedHeader';
import { ScrollToTopButton } from '@/components/ui/ScrollToTopButton';
import { useSectionPullToRefresh } from '@/components/ui/SectionPullToRefreshContext';
import {
  useScrollToTopControl,
  type ScrollToTopTarget,
} from '@/hooks/useScrollToTopControl';
import { useContentBottomInset } from '@/hooks/useContentBottomInset';
import { useFeedViewportStore } from '@/stores/useFeedViewportStore';
import { useFeedViewportPublisher } from '@/hooks/useFeedViewportPublisher';
import { FEED_SCROLL_STEP_PX } from '@/utils/feedWindow';
import type { SectionId } from '@/constants/swipeNavigation';
import { resolveChromeHeight, sumChromeHeights } from '@/utils/sectionChrome';

/** Matches ProfileVitalBar / CSS transition: opacity/transform .22s ease */
const REVEAL_DURATION_MS = 220;
const REVEAL_TIMING = {
  duration: REVEAL_DURATION_MS,
  easing: Easing.ease,
};
/** Reveal when header is almost off-screen (8px remaining). */
const REVEAL_SLACK_PX = 8;
/** Hide hysteresis band — same 32px gap as profile chrome (300/260). */
const HIDE_SLACK_PX = 40;
/** iOS: gap between pinned tabs and first content, kept in the content inset (not the opaque chrome). */
const TABS_CONTENT_GAP = 16;

interface SectionTabsScrollLayoutProps {
  sectionId: SectionId;
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  pages: SectionPagerPage[];
  /** Hide the GuardedHeader (e.g. while a collection detail is open). */
  hideHeader?: boolean;
  /** Hide the section Tabs and disable swiping between them. */
  hideTabs?: boolean;
  /** Pinned above the scrolling content (never scrolls away), e.g. an opened collection's header. */
  stickyHeader?: ReactNode;
}

/**
 * iOS: each tab owns its ScrollView inside a PagerView, so GuardedHeader +
 * Tabs are an overlay driven by the active page's scroll offset. The header
 * scrolls away with the feed and the tabs stay pinned (pages inset their
 * content by the chrome height).
 *
 * Android: KeyboardAwareScrollView as the section root (Smart Pick pattern)
 * with header + tabs + a content-sized active page inside. Plain ScrollView /
 * flex-fill feed chains paint blank on Android. A sticky Tabs overlay fades in
 * once the header has scrolled away. Swipes are a pan inside SectionPager that
 * wraps only the page body, so the chrome never moves.
 */
export function SectionTabsScrollLayout(props: SectionTabsScrollLayoutProps) {
  if (Platform.OS === 'android') {
    return <AndroidSectionTabsScrollLayout {...props} />;
  }
  return <IosSectionTabsScrollLayout {...props} />;
}

/**
 * Binary timed reveal driven by header height (measured via onLayout).
 * Show when scrollY > headerHeight - 8; hide when scrollY < headerHeight - 40.
 * `updateFromScrollY` is a worklet so it runs on the UI thread from the scroll
 * handler (no JS hop per frame).
 */
function useStickyTabsReveal() {
  const hideProgress = useSharedValue(0);
  const hideProgressTarget = useSharedValue(0);
  const headerHeightSv = useSharedValue(0);

  const updateFromScrollY = (y: number) => {
    'worklet';
    const height = headerHeightSv.value;
    if (height <= 0) return;

    const revealAt = height - REVEAL_SLACK_PX;
    const hideAt = height - HIDE_SLACK_PX;
    let nextTarget = hideProgressTarget.value;

    if (y > revealAt) {
      nextTarget = 1;
    } else if (y < hideAt) {
      nextTarget = 0;
    }

    if (hideProgressTarget.value !== nextTarget) {
      hideProgressTarget.value = nextTarget;
      hideProgress.value = withTiming(nextTarget, REVEAL_TIMING);
    }
  };

  const resetReveal = useCallback(() => {
    hideProgress.value = 0;
    hideProgressTarget.value = 0;
  }, [hideProgress, hideProgressTarget]);

  return { hideProgress, headerHeightSv, updateFromScrollY, resetReveal };
}

function SectionInFlowChrome({
  tabs,
  activeTab,
  onTabChange,
  onHeaderHeight,
  splashTarget,
  hideHeader,
  hideTabs,
}: {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onHeaderHeight: (height: number) => void;
  splashTarget: boolean;
  hideHeader: boolean;
  hideTabs: boolean;
}) {
  const handleHeaderLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onHeaderHeight(event.nativeEvent.layout.height);
    },
    [onHeaderHeight],
  );

  return (
    <>
      {hideHeader ? null : (
        <View className="px-4" onLayout={handleHeaderLayout}>
          <GuardedHeader splashTarget={splashTarget} />
        </View>
      )}
      {hideTabs ? null : (
        <View className="px-4 pt-2 mb-4">
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={onTabChange}
            className="border-b-0"
          />
        </View>
      )}
    </>
  );
}

function StickySectionTabs({
  tabs,
  activeTab,
  onTabChange,
  hideProgress,
}: {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  hideProgress: SharedValue<number>;
}) {
  const [interactive, setInteractive] = useState(false);

  useAnimatedReaction(
    () => hideProgress.value > 0.01,
    (visible, prev) => {
      if (visible === prev) return;
      runOnJS(setInteractive)(visible);
    },
    [hideProgress],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: hideProgress.value,
    transform: [
      { translateY: interpolate(hideProgress.value, [0, 1], [-8, 0]) },
    ],
  }));

  return (
    <View
      style={styles.stickyHost}
      pointerEvents={interactive ? 'auto' : 'none'}
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? 'yes' : 'no-hide-descendants'}
    >
      <Animated.View
        style={animatedStyle}
        className="bg-page/95 px-4 pt-2 dark:bg-dk-page/95"
      >
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={onTabChange}
          className="border-b-0"
        />
      </Animated.View>
    </View>
  );
}

function IosSectionTabsScrollLayout({
  sectionId,
  tabs,
  activeTab,
  onTabChange,
  pages,
  hideHeader = false,
  hideTabs = false,
  stickyHeader,
}: SectionTabsScrollLayoutProps) {
  const scrollRef = useRef<ScrollToTopTarget | null>(null);
  const [stickyHeight, setStickyHeight] = useState(0);
  const handleStickyLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setStickyHeight((prev) => (prev === height ? prev : height));
  }, []);
  const { visible, onScrollY, scrollToTop } = useScrollToTopControl(scrollRef);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [tabsHeight, setTabsHeight] = useState(0);
  const scrollY = useSharedValue(0);
  const headerHeightSv = useSharedValue(0);

  const handleActiveScrollRef = useCallback((ref: ScrollToTopTarget | null) => {
    scrollRef.current = ref;
  }, []);

  const { registerScrollToY } = useSectionPullToRefresh();
  useEffect(() => {
    // Page content starts below the chrome inset, which the page scroller already accounts for.
    registerScrollToY((y) =>
      scrollRef.current?.scrollTo?.({ y, animated: true }),
    );
    return () => registerScrollToY(null);
  }, [registerScrollToY]);

  const handleTabChange = useCallback(
    (tabId: string) => {
      onTabChange(tabId);
      onScrollY(0);
      scrollY.value = 0;
    },
    [onScrollY, onTabChange, scrollY],
  );

  const applyHeaderHeight = useCallback(
    (height: number) => {
      headerHeightSv.value = height;
      setHeaderHeight((prev) => (prev === height ? prev : height));
    },
    [headerHeightSv],
  );

  // chromeHeight already ignores the stale measurement; zero the UI-thread copy too.
  const zeroHeaderHeightSv = useCallback(() => {
    headerHeightSv.value = 0;
  }, [headerHeightSv]);
  useEffect(() => {
    if (hideHeader) zeroHeaderHeightSv();
  }, [hideHeader, zeroHeaderHeightSv]);

  const handleHeaderLayout = useCallback(
    (event: LayoutChangeEvent) => {
      applyHeaderHeight(event.nativeEvent.layout.height);
    },
    [applyHeaderHeight],
  );

  const handleTabsLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setTabsHeight((prev) => (prev === height ? prev : height));
  }, []);

  // Header scrolls away with the feed; tabs end up flush at the top.
  // Overscroll (negative y) keeps the chrome in place.
  const chromeStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: -Math.min(Math.max(scrollY.value, 0), headerHeightSv.value),
      },
    ],
  }));

  const chromeHeight = sumChromeHeights(
    resolveChromeHeight(hideHeader, headerHeight),
    resolveChromeHeight(hideTabs, tabsHeight),
    resolveChromeHeight(!stickyHeader, stickyHeight),
  );

  return (
    <View className="bg-page dark:bg-dk-page" style={styles.column}>
      <View style={styles.pagerHost} collapsable={false}>
        <SectionPager
          scrollable
          lazy
          sectionId={sectionId}
          pages={pages}
          activeId={activeTab}
          onActiveIdChange={handleTabChange}
          onActiveScrollRef={handleActiveScrollRef}
          onScrollY={onScrollY}
          contentInsetTop={chromeHeight + TABS_CONTENT_GAP}
          scrollY={scrollY}
          swipeEnabled={!hideTabs}
        />
      </View>
      <Animated.View style={[styles.iosChrome, chromeStyle]} pointerEvents="box-none">
        {hideHeader ? null : (
          <View
            className="bg-page px-4 dark:bg-dk-page"
            onLayout={handleHeaderLayout}
          >
            <GuardedHeader splashTarget={sectionId === 'home'} />
          </View>
        )}
        {hideTabs ? null : (
          <View
            className="bg-page px-4 pt-2 dark:bg-dk-page"
            onLayout={handleTabsLayout}
          >
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              className="border-b-0"
            />
          </View>
        )}
      </Animated.View>
      {stickyHeader ? (
        <View
          className="bg-page dark:bg-dk-page"
          style={styles.iosChrome}
          onLayout={handleStickyLayout}
        >
          {stickyHeader}
        </View>
      ) : null}
      <ScrollToTopButton visible={visible} onPress={scrollToTop} />
    </View>
  );
}

interface ScrollToTopOverlayHandle {
  onScrollY: (y: number) => void;
}

/**
 * Owns the scroll-to-top visibility state so that flipping it re-renders only
 * the button, not the whole feed behind it (Android feed is not virtualized).
 */
const ScrollToTopOverlay = forwardRef<
  ScrollToTopOverlayHandle,
  { scrollRef: RefObject<ScrollToTopTarget | null> }
>(function ScrollToTopOverlay({ scrollRef }, ref) {
  const { visible, onScrollY, scrollToTop } = useScrollToTopControl(scrollRef);
  useImperativeHandle(ref, () => ({ onScrollY }), [onScrollY]);
  return <ScrollToTopButton visible={visible} onPress={scrollToTop} />;
});

/** Scroll-to-top button: min Y to show, and Y delta between JS notifications. */
const SCROLL_TOP_SHOW_Y = 200;
const SCROLL_NOTIFY_DELTA_PX = 32;
/** Distance from the bottom that triggers the next infinite-scroll page. */
const LOAD_MORE_DISTANCE_PX = 240;
const LOAD_MORE_DELTA_PX = 24;

function AndroidSectionTabsScrollLayout({
  sectionId,
  tabs,
  activeTab,
  onTabChange,
  pages,
  hideHeader = false,
  hideTabs = false,
  stickyHeader,
}: SectionTabsScrollLayoutProps) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const contentBottomInset = useContentBottomInset();
  const { infiniteScrollHandler } = useSectionPullToRefresh();
  const infiniteScrollHandlerRef = useRef(infiniteScrollHandler);
  infiniteScrollHandlerRef.current = infiniteScrollHandler;
  const scrollToTopRef = useRef<ScrollToTopOverlayHandle>(null);
  const pagerTopRef = useRef(0);
  const { registerScrollToY } = useSectionPullToRefresh();
  useEffect(() => {
    registerScrollToY((y) =>
      scrollRef.current?.scrollTo({ y: pagerTopRef.current + y, animated: true }),
    );
    return () => registerScrollToY(null);
  }, [registerScrollToY, scrollRef]);
  const handlePagerLayout = useCallback((event: LayoutChangeEvent) => {
    pagerTopRef.current = event.nativeEvent.layout.y;
  }, []);
  const onScrollY = useCallback((y: number) => {
    scrollToTopRef.current?.onScrollY(y);
  }, []);
  const { hideProgress, headerHeightSv, updateFromScrollY, resetReveal } =
    useStickyTabsReveal();

  const lastNotifiedY = useSharedValue(0);
  const lastLoadCheckY = useSharedValue(0);
  const lastWindowedY = useSharedValue(0);
  const nearBottom = useSharedValue(false);

  const {
    publishScrollY: publishFeedScrollY,
    onContentSizeChange: handleContentSizeChange,
    onLayout: handleScrollViewLayout,
  } = useFeedViewportPublisher(useFeedViewportStore);

  const checkLoadMore = useCallback(() => {
    const handler = infiniteScrollHandlerRef.current;
    if (handler?.hasNextPage && !handler.isFetchingNextPage) {
      handler.onLoadMore();
    }
  }, []);

  // A fetch can finish while the user is parked at the bottom (no scroll
  // events); re-check so the next page still loads.
  const hasNextPage = infiniteScrollHandler?.hasNextPage ?? false;
  const isFetchingNextPage = infiniteScrollHandler?.isFetchingNextPage ?? false;
  useEffect(() => {
    if (nearBottom.value && hasNextPage && !isFetchingNextPage) {
      checkLoadMore();
    }
  }, [checkLoadMore, hasNextPage, isFetchingNextPage, nearBottom]);

  const handleTabChange = useCallback(
    (tabId: string) => {
      onTabChange(tabId);
      onScrollY(0);
      resetReveal();
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      lastWindowedY.value = 0;
      useFeedViewportStore.getState().reset();
    },
    [lastWindowedY, onScrollY, onTabChange, resetReveal, scrollRef],
  );

  const handleHeaderHeight = useCallback(
    (height: number) => {
      headerHeightSv.value = height;
    },
    [headerHeightSv],
  );

  useEffect(() => {
    if (hideHeader) handleHeaderHeight(0);
    // Scroll updates are skipped while the header height is 0, so clear any
    // stale sticky-tabs reveal or it reappears over the in-flow tabs on close.
    if (hideHeader || hideTabs) resetReveal();
  }, [hideHeader, hideTabs, handleHeaderHeight, resetReveal]);

  // Runs on the UI thread: JS only hears about threshold crossings / coarse
  // steps, not every frame (a 120 Hz foldable otherwise floods the JS thread).
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      updateFromScrollY(y);

      if (Math.abs(y - lastWindowedY.value) >= FEED_SCROLL_STEP_PX) {
        lastWindowedY.value = y;
        runOnJS(publishFeedScrollY)(y);
      }

      const lastY = lastNotifiedY.value;
      if (
        Math.abs(y - lastY) >= SCROLL_NOTIFY_DELTA_PX ||
        y >= SCROLL_TOP_SHOW_Y !== lastY >= SCROLL_TOP_SHOW_Y
      ) {
        lastNotifiedY.value = y;
        runOnJS(onScrollY)(y);
      }

      const distanceFromBottom =
        event.contentSize.height - event.layoutMeasurement.height - y;
      const near = distanceFromBottom < LOAD_MORE_DISTANCE_PX;
      if (
        near &&
        (!nearBottom.value ||
          Math.abs(y - lastLoadCheckY.value) >= LOAD_MORE_DELTA_PX)
      ) {
        lastLoadCheckY.value = y;
        runOnJS(checkLoadMore)();
      }
      nearBottom.value = near;
    },
  });

  return (
    <View className="bg-page dark:bg-dk-page" style={styles.column}>
      {stickyHeader ? (
        <View className="bg-page dark:bg-dk-page">{stickyHeader}</View>
      ) : null}
      <View className="relative flex-1 bg-page dark:bg-dk-page">
        <Animated.ScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={{ paddingBottom: contentBottomInset }}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          onScroll={scrollHandler}
          onContentSizeChange={handleContentSizeChange}
          onLayout={handleScrollViewLayout}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          <SectionInFlowChrome
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            onHeaderHeight={handleHeaderHeight}
            splashTarget={sectionId === 'home'}
            hideHeader={hideHeader}
            hideTabs={hideTabs}
          />
          <View onLayout={handlePagerLayout}>
            <SectionPager
              lazy
              sectionId={sectionId}
              pages={pages}
              activeId={activeTab}
              onActiveIdChange={handleTabChange}
              swipeEnabled={!hideTabs}
            />
          </View>
        </Animated.ScrollView>
      </View>
      {hideTabs ? null : (
        <StickySectionTabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          hideProgress={hideProgress}
        />
      )}
      <ScrollToTopOverlay ref={scrollToTopRef} scrollRef={scrollRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    minHeight: 0,
  },
  fill: {
    flex: 1,
  },
  pagerHost: {
    flex: 1,
    minHeight: 0,
  },
  /** iOS collapsing chrome: overlays the pager; pages inset their content below it. */
  iosChrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  /** Top-anchored only — must not fill the screen or it steals feed touches. */
  stickyHost: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
});
