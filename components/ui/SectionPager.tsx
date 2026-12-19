import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import PagerView, {
  type PageScrollStateChangedNativeEvent,
  type PagerViewOnPageScrollEvent,
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useIsFocused } from "expo-router";
import { usePathname, useRouter, type Href } from "expo-router";
import {
  getAdjacentSection,
  getSectionId,
  type SectionId,
} from "@/constants/swipeNavigation";
import { useSectionRouteStore } from "@/stores/useSectionRouteStore";
import { useSectionSwipeStore } from "@/stores/useSectionSwipeStore";
import { navigateToSection } from "@/utils/navigateToSection";
import { pathnameMatchesTabId } from "@/utils/sectionTabSync";
import { AppRefreshControl } from "@/components/ui/AppRefreshControl";
import {
  FillPagerView,
  pagerPageFillStyle,
} from "@/components/ui/FillPagerView";
import { useSectionPullToRefresh } from "@/components/ui/SectionPullToRefreshContext";
import { useContentBottomInset } from "@/hooks/useContentBottomInset";
import { useFeedViewportPublisher } from "@/hooks/useFeedViewportPublisher";
import { usePagerHighlightScroll } from "@/hooks/usePagerHighlightScroll";
import {
  createFeedViewportStore,
  FeedViewportContext,
} from "@/stores/useFeedViewportStore";
import { FEED_SCROLL_STEP_PX, shouldLoadMore } from "@/utils/feedWindow";
import type { ScrollToTopTarget } from "@/hooks/useScrollToTopControl";

export interface SectionPagerPage {
  id: string;
  href: Href;
  render: () => ReactNode;
}

interface SectionPagerProps {
  pages: SectionPagerPage[];
  activeId: string;
  onActiveIdChange: (id: string) => void;
  /** Header / tab bar above the pager. */
  chrome?: ReactNode;
  /**
   * Footer section this pager belongs to. When set, "active" is derived from
   * pathname (shells stay mounted in SectionShellPager). Omit for stack
   * routes like Profile (falls back to useIsFocused).
   */
  sectionId?: SectionId;
  /**
   * Fill the remaining height of the parent even without `chrome` (Android
   * single-page branch). Use when the pager is hosted inside another
   * flex container, e.g. Search's shared results sheet.
   */
  fill?: boolean;
  /**
   * When true, sizes to measured page content for use inside a parent
   * ScrollView instead of filling the remaining viewport height.
   */
  embedded?: boolean;
  /**
   * When true, each page is a flex-fill ScrollView (PTR + infinite scroll).
   * Use instead of `embedded` for Home/Saved so tall feeds scroll reliably.
   * Requires SectionPullToRefreshProvider.
   */
  scrollable?: boolean;
  /**
   * Mount the active page plus adjacent neighbours only. Visited pages stay
   * mounted so swipe-back keeps filter state. Use on Profile so inactive tabs
   * do not fetch or render their full card trees.
   */
  lazy?: boolean;
  /** Active tab ScrollView for scroll-to-top (scrollable mode). */
  onActiveScrollRef?: (ref: ScrollToTopTarget | null) => void;
  /** Forward active-page scroll Y for scroll-to-top visibility. */
  onScrollY?: (y: number) => void;
  /**
   * Scrollable mode, iOS: height of section chrome overlaid above the pager.
   * Pages inset their content by this amount so the chrome can collapse.
   */
  contentInsetTop?: number;
  /** Scrollable mode: receives the active page's scroll Y (0 = top, inset removed). */
  scrollY?: SharedValue<number>;
  /**
   * Tab-bar highlight (pass the same value to `Tabs`). When set, swipes move it
   * on the UI thread in step with the content, and `onActiveIdChange` fires
   * once when the page settles instead of mid-drag — so the heavy re-render a
   * tab change triggers never competes with the gesture.
   */
  highlightIndex?: SharedValue<number>;
  /** Set false to disable swiping between tabs (e.g. while the tab bar is hidden). */
  swipeEnabled?: boolean;
}

/** Stable boundary so feed trees bail out when only `isActive` changes. */
const PagerPageContent = memo(function PagerPageContent({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
});

/**
 * Fraction of a page drag after which the tab bar treats the next sub-tab as
 * active. Small on purpose: the underline follows the finger instead of waiting
 * for the halfway point. Abandoned drags scroll back through the same threshold
 * and onPageSelected settles the final value, so it self-corrects.
 */
const PAGE_COMMIT_THRESHOLD = 0.15;
const SWIPE_DISTANCE_THRESHOLD = 72;
const SWIPE_VELOCITY_THRESHOLD = 700;
const FAIL_OFFSET_Y = 16;
const ACTIVE_OFFSET_X = 12;
/** Android content pan: wider than the edge strips so vertical scroll wins. */
const ANDROID_ACTIVE_OFFSET_X = 20;
const SLIDE_OUT_MS = 140;
const SLIDE_IN_MS = 160;
const EDGE_STRIP_WIDTH = 28;
const EMBEDDED_MIN_HEIGHT = 200;
const PROFILE_HREF = "/profile" as Href;
/**
 * Nested ViewPager2 + vertical ScrollView/FlatList paints blank pages on
 * Android even when the pager has a real size. Skip the inner pager there and
 * mount only the active tab (tab bar + outer shell swipe still work).
 */
const USE_INNER_PAGER = Platform.OS !== "android";

function SectionScrollablePage({
  pageId,
  isActive,
  onActiveScrollRef,
  onScrollY,
  contentInsetTop = 0,
  scrollY,
  children,
}: {
  pageId: string;
  isActive: boolean;
  onActiveScrollRef?: (ref: ScrollToTopTarget | null) => void;
  onScrollY?: (y: number) => void;
  contentInsetTop?: number;
  scrollY?: SharedValue<number>;
  children: ReactNode;
}) {
  const scrollRef = useRef<Animated.ScrollView>(null);
  const contentBottomInset = useContentBottomInset();
  // Each page scrolls independently, so it windows against its own viewport.
  const [viewportStore] = useState(createFeedViewportStore);
  const {
    publishScrollY,
    onContentSizeChange: handleContentSizeChange,
    onLayout: handleScrollViewLayout,
  } = useFeedViewportPublisher(viewportStore);
  const lastWindowedYRef = useRef(0);
  const { handler, infiniteScrollHandler } = useSectionPullToRefresh();
  const infiniteScrollHandlerRef = useRef(infiniteScrollHandler);
  infiniteScrollHandlerRef.current = infiniteScrollHandler;
  const onScrollYRef = useRef(onScrollY);
  onScrollYRef.current = onScrollY;
  const onActiveScrollRefStable = useRef(onActiveScrollRef);
  onActiveScrollRefStable.current = onActiveScrollRef;
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  // contentInset is iOS-only; Android never receives a chrome inset.
  const insetTop = Platform.OS === "ios" ? contentInsetTop : 0;

  const handleScrollJS = useCallback(
    (rawY: number, viewportHeight: number, contentHeight: number) => {
      if (!isActiveRef.current) return;
      onScrollYRef.current?.(rawY + insetTop);

      if (Math.abs(rawY - lastWindowedYRef.current) >= FEED_SCROLL_STEP_PX) {
        lastWindowedYRef.current = rawY;
        publishScrollY(rawY);
      }

      const infiniteScroll = infiniteScrollHandlerRef.current;
      if (infiniteScroll?.hasNextPage && !infiniteScroll.isFetchingNextPage) {
        const distanceFromBottom = contentHeight - viewportHeight - rawY;
        if (
          shouldLoadMore({ distanceFromBottom, contentHeight, viewportHeight })
        ) {
          infiniteScroll.onLoadMore();
        }
      }
    },
    [insetTop, publishScrollY],
  );

  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll: (event) => {
        const rawY = event.contentOffset.y;
        if (scrollY && isActive) {
          scrollY.set(rawY + insetTop);
        }
        runOnJS(handleScrollJS)(
          rawY,
          event.layoutMeasurement.height,
          event.contentSize.height,
        );
      },
    },
    [handleScrollJS, insetTop, isActive, scrollY],
  );

  useEffect(() => {
    if (!isActive) return;
    // Scroll-to-top callers use y = 0; translate into the inset coordinate space.
    onActiveScrollRefStable.current?.({
      scrollTo: ({ y, animated }) =>
        scrollRef.current?.scrollTo({ y: y - insetTop, animated }),
    });
    scrollRef.current?.scrollTo({ y: -insetTop, animated: false });
    if (scrollY) scrollY.set(0);
    onScrollYRef.current?.(0);
    return () => onActiveScrollRefStable.current?.(null);
  }, [isActive, pageId, insetTop, scrollY]);

  return (
    <View style={styles.feedHost} collapsable={false}>
      <Animated.ScrollView
        ref={scrollRef}
        style={styles.feedScroll}
        contentContainerStyle={{ paddingBottom: contentBottomInset }}
        contentInset={insetTop > 0 ? { top: insetTop } : undefined}
        scrollIndicatorInsets={insetTop > 0 ? { top: insetTop } : undefined}
        contentOffset={insetTop > 0 ? { x: 0, y: -insetTop } : undefined}
        nestedScrollEnabled
        onScroll={scrollHandler}
        onContentSizeChange={handleContentSizeChange}
        onLayout={handleScrollViewLayout}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <AppRefreshControl
            refreshing={handler?.refreshing ?? false}
            onRefresh={() => handler?.onRefresh()}
          />
        }
      >
        <FeedViewportContext.Provider value={viewportStore}>
          {children}
        </FeedViewportContext.Provider>
      </Animated.ScrollView>
    </View>
  );
}

/**
 * Inner-section PagerView for sub-tabs within a footer section.
 * Parent SectionShellPager swipe is enabled on the last sub-tab only when a
 * next section exists (not on Search — Profile uses the right-edge strip).
 * On the first sub-tab, a left-edge strip handles swipe-right → previous
 * section (Drafts → Smart Pick, Picks → Saved); directional offsets keep
 * swipe-left for the inner pager. On Search/People, a right-edge strip
 * handles swipe-left → Profile without stealing swipe-right.
 */
export function SectionPager({
  pages,
  activeId,
  onActiveIdChange,
  chrome,
  fill = false,
  sectionId,
  embedded = false,
  scrollable = false,
  lazy = false,
  onActiveScrollRef,
  onScrollY,
  contentInsetTop,
  scrollY,
  highlightIndex,
  swipeEnabled = true,
}: SectionPagerProps) {
  const { height: screenHeight } = useWindowDimensions();
  const pagerRef = useRef<PagerView>(null);
  const navigatingRef = useRef(false);
  const [pageHeights, setPageHeights] = useState<Record<string, number>>({});
  /** Page the embedded height follows. Only updated while the pager is idle. */
  const [heightPageId, setHeightPageId] = useState<string | null>(activeId);
  const [mountedIds, setMountedIds] = useState<Set<string>>(
    () => new Set(activeId ? [activeId] : []),
  );
  const isPagerIdleRef = useRef(true);
  const router = useRouter();
  const pathname = usePathname();
  const isNavFocused = useIsFocused();
  const storeSection = useSectionRouteStore((s) => s.activeSection);
  const pathSection = getSectionId(pathname);
  // storeSection flips on the tap/swipe, so swipeEnabled, activeHref and the
  // edge strips all switch over instantly. The pathSection !== null clause
  // keeps this false while a stack route (Profile) sits on top — that is what
  // re-arms navigatingRef below.
  const isSectionActive = sectionId
    ? pathSection !== null && (storeSection ?? pathSection) === sectionId
    : isNavFocused;

  const setActiveHref = useSectionRouteStore((s) => s.setActiveHref);
  const rememberSectionHref = useSectionRouteStore(
    (s) => s.rememberSectionHref,
  );
  const requestSection = useSectionRouteStore((s) => s.requestSection);
  const setSwipeEnabled = useSectionSwipeStore((s) => s.setSwipeEnabled);

  const activeIndex = Math.max(
    0,
    pages.findIndex((page) => page.id === activeId),
  );
  const lastIndex = pages.length - 1;
  const nativePageRef = useRef(activeIndex);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const wasSectionActiveRef = useRef(isSectionActive);
  const lastSyncedHrefRef = useRef<string | null>(null);
  const pageHeightsRef = useRef(pageHeights);
  pageHeightsRef.current = pageHeights;

  const highlightAnchor = useSharedValue(activeIndex);
  const highlightPageCount = useSharedValue(pages.length);
  const pagerHighlightScroll = usePagerHighlightScroll({
    highlightIndex,
    anchorIndex: highlightAnchor,
    pageCount: highlightPageCount,
  });

  // Committed tab changes (taps, "See all", resets, settled swipes) re-anchor
  // the UI-thread highlight logic.
  useEffect(() => {
    highlightAnchor.set(activeIndex);
    highlightPageCount.set(pages.length);
  }, [activeIndex, highlightAnchor, highlightPageCount, pages.length]);

  const syncNativePage = useCallback((index: number) => {
    nativePageRef.current = index;
    pagerRef.current?.setPageWithoutAnimation(index);
  }, []);

  const previousSection = sectionId
    ? getAdjacentSection(sectionId, "right")
    : null;
  const showPrevSectionStrip =
    Boolean(previousSection) && isSectionActive && activeIndex === 0;
  const showProfileStrip =
    sectionId === "search" && isSectionActive && activeIndex === lastIndex;

  useEffect(() => {
    if (nativePageRef.current === activeIndex) return;
    syncNativePage(activeIndex);
  }, [activeIndex, syncNativePage]);

  // Re-sync native page when section reactivates (e.g. back from Profile stack).
  useEffect(() => {
    const wasActive = wasSectionActiveRef.current;
    wasSectionActiveRef.current = isSectionActive;
    if (!isSectionActive || wasActive) return;
    syncNativePage(activeIndex);
  }, [isSectionActive, activeIndex, syncNativePage]);

  useEffect(() => {
    if (!isSectionActive) return;
    const page = pages[activeIndex];
    if (!page) return;
    rememberSectionHref(page.href);
    setActiveHref(page.href);
  }, [activeIndex, isSectionActive, pages, rememberSectionHref, setActiveHref]);

  // Silent URL sync — pathname intentionally omitted from deps to avoid replace loops.
  useEffect(() => {
    if (!isSectionActive || !sectionId) return;
    const page = pages[activeIndex];
    if (!page) return;

    if (pathnameMatchesTabId(pathname, page.id)) {
      lastSyncedHrefRef.current = String(page.href);
      return;
    }

    const hrefKey = String(page.href);
    if (lastSyncedHrefRef.current !== hrefKey) {
      lastSyncedHrefRef.current = hrefKey;
      router.replace(page.href);
    }
  }, [activeIndex, isSectionActive, pages, router, sectionId]);

  useEffect(() => {
    if (!isSectionActive) {
      navigatingRef.current = false;
      return;
    }
    const hasNextSection =
      sectionId != null && getAdjacentSection(sectionId, "left") != null;
    // Android has no inner PagerView: SectionPager's own pan handles tabs and
    // section edges, so the shell pan only applies to single-page sections.
    const allowParentSwipe = USE_INNER_PAGER
      ? pages.length <= 1 || (activeIndex === lastIndex && hasNextSection)
      : pages.length <= 1;
    setSwipeEnabled(allowParentSwipe);
  }, [
    activeIndex,
    isSectionActive,
    lastIndex,
    pages.length,
    sectionId,
    setSwipeEnabled,
  ]);

  const navigateToPreviousSection = useCallback(() => {
    if (!sectionId || navigatingRef.current) return;
    const previous = getAdjacentSection(sectionId, "right");
    if (!previous) return;
    navigatingRef.current = true;
    const currentHref = pages[activeIndex]?.href;
    // Highlight and shell slide start on the gesture; the URL follows.
    requestSection(previous);
    navigateToSection(router, previous, { fromHref: currentHref });
  }, [activeIndex, pages, requestSection, router, sectionId]);

  const navigateToNextSection = useCallback(() => {
    if (!sectionId || navigatingRef.current) return;
    const next = getAdjacentSection(sectionId, "left");
    if (!next) return;
    navigatingRef.current = true;
    const currentHref = pages[activeIndex]?.href;
    requestSection(next);
    navigateToSection(router, next, { fromHref: currentHref });
  }, [activeIndex, pages, requestSection, router, sectionId]);

  const navigateToProfile = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    router.push(PROFILE_HREF);
  }, [router]);

  const handlePrevSectionPanEnd = useCallback(
    (translationX: number, velocityX: number) => {
      if (navigatingRef.current) return;
      const committed =
        translationX > SWIPE_DISTANCE_THRESHOLD ||
        velocityX > SWIPE_VELOCITY_THRESHOLD;
      if (committed) navigateToPreviousSection();
    },
    [navigateToPreviousSection],
  );

  const handleProfilePanEnd = useCallback(
    (translationX: number, velocityX: number) => {
      if (navigatingRef.current) return;
      const committed =
        translationX < -SWIPE_DISTANCE_THRESHOLD ||
        velocityX < -SWIPE_VELOCITY_THRESHOLD;
      if (committed) navigateToProfile();
    },
    [navigateToProfile],
  );

  /** Page selected mid-gesture, committed once the pager comes to rest. */
  const pendingSelectedIndexRef = useRef<number | null>(null);

  const commitSelectedIndex = useCallback(
    (index: number) => {
      const page = pages[index];
      if (page && page.id !== activeId) {
        onActiveIdChange(page.id);
      }
    },
    [activeId, onActiveIdChange, pages],
  );

  const handlePageSelected = useCallback(
    (event: PagerViewOnPageSelectedEvent) => {
      if (!isSectionActive) return;
      const index = event.nativeEvent.position;
      nativePageRef.current = index;
      // iOS selects the page partway through the drag. A tab change re-renders
      // and lazily mounts pages, and mutating the pager's children mid-gesture
      // makes it snap back. The highlight is already live on the UI thread, so
      // hold the commit until the pager is idle.
      if (highlightIndex && !isPagerIdleRef.current) {
        pendingSelectedIndexRef.current = index;
        return;
      }
      pendingSelectedIndexRef.current = null;
      commitSelectedIndex(index);
    },
    [commitSelectedIndex, highlightIndex, isSectionActive],
  );

  const handlePageScroll = useCallback(
    (event: PagerViewOnPageScrollEvent) => {
      if (!isSectionActive) return;
      const { position, offset } = event.nativeEvent;
      const settledIndex =
        offset > PAGE_COMMIT_THRESHOLD ? position + 1 : position;
      const settledPage = pages[settledIndex];
      if (settledPage && settledPage.id !== activeId) {
        nativePageRef.current = settledIndex;
        onActiveIdChange(settledPage.id);
      }
    },
    [activeId, isSectionActive, onActiveIdChange, pages],
  );

  const handleEmbeddedPageLayout = useCallback(
    (pageId: string, event: LayoutChangeEvent) => {
      const height = event.nativeEvent.layout.height;
      if (height <= 0) return;
      if (pageHeightsRef.current[pageId] === height) return;
      setPageHeights((prev) => ({ ...prev, [pageId]: height }));
    },
    [],
  );

  // Resizing a PagerView mid-gesture cancels the in-flight transition — the
  // native pager snaps back to the page the drag started from. activeId commits
  // at PAGE_COMMIT_THRESHOLD, well before the drag ends, so the height follows
  // it only once the pager has come to rest.
  const handlePageScrollStateChanged = useCallback(
    (event: PageScrollStateChangedNativeEvent) => {
      const isIdle = event.nativeEvent.pageScrollState === "idle";
      isPagerIdleRef.current = isIdle;
      if (isIdle) {
        const pendingIndex = pendingSelectedIndexRef.current;
        pendingSelectedIndexRef.current = null;
        if (pendingIndex !== null && isSectionActive) {
          commitSelectedIndex(pendingIndex);
        }
        setHeightPageId(pages[activeIndexRef.current]?.id ?? null);
      }
    },
    [commitSelectedIndex, isSectionActive, pages],
  );

  // Tab-bar taps jump without a gesture, so the height can follow immediately.
  useEffect(() => {
    if (isPagerIdleRef.current) setHeightPageId(activeId);
  }, [activeId]);

  useEffect(() => {
    if (!lazy) return;
    const index = Math.max(
      0,
      pages.findIndex((page) => page.id === activeId),
    );
    setMountedIds((prev) => {
      const next = new Set(prev);
      const add = (page: SectionPagerPage | undefined) => {
        if (page) next.add(page.id);
      };
      add(pages[index]);
      add(pages[index - 1]);
      add(pages[index + 1]);
      if (next.size === prev.size && [...next].every((id) => prev.has(id))) {
        return prev;
      }
      return next;
    });
  }, [activeId, lazy, pages]);

  // Sizing to the tallest page would give every short tab the tallest tab's
  // trailing dead space. screenHeight is a one-frame placeholder until the first
  // measurement lands.
  const embeddedPagerHeight = embedded
    ? Math.max(
        EMBEDDED_MIN_HEIGHT,
        (heightPageId != null ? pageHeights[heightPageId] : undefined) ??
          screenHeight,
      )
    : EMBEDDED_MIN_HEIGHT;

  const fillPages = !embedded || scrollable;

  // Content trees are independent of activeId so tab switches do not rebuild
  // every feed. PagerPageContent memo-bails when only the scroll shell updates.
  const pageContents = useMemo(
    () =>
      pages.map((page) => {
        const shouldRender = !lazy || mountedIds.has(page.id);
        const content = shouldRender ? (
          page.render()
        ) : (
          <View style={{ minHeight: EMBEDDED_MIN_HEIGHT }} />
        );
        return {
          id: page.id,
          content: <PagerPageContent>{content}</PagerPageContent>,
        };
      }),
    [lazy, mountedIds, pages],
  );

  const renderedPages = useMemo(
    () =>
      pageContents.map(({ id, content }) => {
        let body: ReactNode = content;
        if (scrollable) {
          body = (
            <SectionScrollablePage
              pageId={id}
              isActive={id === activeId}
              onActiveScrollRef={onActiveScrollRef}
              onScrollY={onScrollY}
              contentInsetTop={contentInsetTop}
              scrollY={scrollY}
            >
              {content}
            </SectionScrollablePage>
          );
        } else if (embedded) {
          // PagerView absoluteFills its direct children, so this wrapper always
          // measures the pager itself. The inner view is the real content height.
          body = (
            <View
              collapsable={false}
              onLayout={(event) => handleEmbeddedPageLayout(id, event)}
            >
              {content}
            </View>
          );
        }

        return (
          <View
            key={id}
            style={fillPages ? pagerPageFillStyle : undefined}
            collapsable={false}
          >
            {body}
          </View>
        );
      }),
    [
      activeId,
      embedded,
      fillPages,
      handleEmbeddedPageLayout,
      onActiveScrollRef,
      onScrollY,
      contentInsetTop,
      scrollY,
      pageContents,
      scrollable,
    ],
  );

  const prevSectionPan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(showPrevSectionStrip)
        .activeOffsetX(ACTIVE_OFFSET_X)
        .failOffsetX(-ACTIVE_OFFSET_X)
        .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
        .onEnd((event) => {
          "worklet";
          runOnJS(handlePrevSectionPanEnd)(event.translationX, event.velocityX);
        }),
    [handlePrevSectionPanEnd, showPrevSectionStrip],
  );

  const profilePan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(showProfileStrip)
        .activeOffsetX(-ACTIVE_OFFSET_X)
        .failOffsetX(ACTIVE_OFFSET_X)
        .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
        .onEnd((event) => {
          "worklet";
          runOnJS(handleProfilePanEnd)(event.translationX, event.velocityX);
        }),
    [handleProfilePanEnd, showProfileStrip],
  );

  // Android only: PagerView blanks feeds there, so swipes are a content pan.
  // dir > 0 = swiped right (previous), dir < 0 = swiped left (next).
  const hasNextSection =
    sectionId != null && getAdjacentSection(sectionId, "left") != null;
  const canGoPrevious = activeIndex > 0 || previousSection != null;
  const canGoNext =
    activeIndex < lastIndex || hasNextSection || sectionId === "search";
  const { width: screenWidth } = useWindowDimensions();
  const slideX = useSharedValue(0);
  const slideOpacity = useSharedValue(1);

  const commitAndroidSwipe = useCallback(
    (dir: number) => {
      if (dir > 0) {
        if (activeIndex > 0) onActiveIdChange(pages[activeIndex - 1].id);
        else navigateToPreviousSection();
      } else if (activeIndex < lastIndex) {
        onActiveIdChange(pages[activeIndex + 1].id);
      } else if (hasNextSection) {
        navigateToNextSection();
      } else if (sectionId === "search") {
        navigateToProfile();
      }
    },
    [
      activeIndex,
      hasNextSection,
      lastIndex,
      navigateToNextSection,
      navigateToPreviousSection,
      navigateToProfile,
      onActiveIdChange,
      pages,
      sectionId,
    ],
  );

  const androidPan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!USE_INNER_PAGER && isSectionActive && swipeEnabled)
        .activeOffsetX([-ANDROID_ACTIVE_OFFSET_X, ANDROID_ACTIVE_OFFSET_X])
        .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
        .onUpdate((event) => {
          "worklet";
          const dx = event.translationX;
          const allowed = dx > 0 ? canGoPrevious : canGoNext;
          slideX.set(allowed ? dx : 0);
        })
        .onEnd((event) => {
          "worklet";
          const dx = event.translationX;
          const dir = dx > 0 ? 1 : -1;
          const allowed = dir > 0 ? canGoPrevious : canGoNext;
          const committed =
            allowed &&
            (Math.abs(dx) > SWIPE_DISTANCE_THRESHOLD ||
              Math.abs(event.velocityX) > SWIPE_VELOCITY_THRESHOLD);
          if (!committed) {
            slideX.set(withTiming(0, { duration: SLIDE_IN_MS }));
            return;
          }
          // Highlight the target tab on release, not after the slide-out and
          // the JS commit.
          if (highlightIndex) {
            if (dir > 0 && activeIndex > 0) {
              highlightIndex.set(activeIndex - 1);
            } else if (dir < 0 && activeIndex < lastIndex) {
              highlightIndex.set(activeIndex + 1);
            }
          }
          slideX.set(
            withTiming(
              dir * screenWidth,
              { duration: SLIDE_OUT_MS },
              (finished) => {
                if (!finished) return;
                runOnJS(commitAndroidSwipe)(dir);
                // Content swaps on the JS thread; enter from the opposite side
                // after a short fade so the old page never flashes back in.
                slideOpacity.set(0);
                slideX.set(-dir * screenWidth * 0.25);
                slideOpacity.set(
                  withDelay(40, withTiming(1, { duration: SLIDE_IN_MS })),
                );
                slideX.set(
                  withDelay(40, withTiming(0, { duration: SLIDE_IN_MS })),
                );
              },
            ),
          );
        }),
    [
      activeIndex,
      canGoNext,
      canGoPrevious,
      commitAndroidSwipe,
      highlightIndex,
      isSectionActive,
      lastIndex,
      screenWidth,
      slideOpacity,
      slideX,
      swipeEnabled,
    ],
  );

  const slideStyle = useAnimatedStyle(() => ({
    opacity: slideOpacity.value,
    transform: [{ translateX: slideX.value }],
  }));

  const isEmbeddedHeight = embedded && !scrollable;
  const activePage = pages[activeIndex] ?? pages[0];

  // Android: never mount ViewPager2 around feeds (including Profile embedded).
  // Search (chrome prop, fills column): remaining-height flex host for map/sheet.
  // Profile (embedded in parent scroll): content-sized active tab only.
  // Home/Saved (no chrome; inside parent KAV): content-sized so Yoga does not collapse.
  if (!USE_INNER_PAGER) {
    const shouldRenderActive =
      activePage != null && (!lazy || mountedIds.has(activePage.id));
    // Search passes chrome into this pager; Home/Saved Android keep chrome as
    // siblings in KeyboardAwareScrollView and omit the chrome prop.
    const fillRemaining = !embedded && (scrollable || chrome != null || fill);

    let activeBody: ReactNode = null;
    if (activePage != null) {
      const content = shouldRenderActive ? (
        <PagerPageContent>{activePage.render()}</PagerPageContent>
      ) : (
        <View style={{ minHeight: EMBEDDED_MIN_HEIGHT }} />
      );

      if (scrollable) {
        activeBody = (
          <SectionScrollablePage
            pageId={activePage.id}
            isActive
            onActiveScrollRef={onActiveScrollRef}
            onScrollY={onScrollY}
            contentInsetTop={contentInsetTop}
            scrollY={scrollY}
          >
            {content}
          </SectionScrollablePage>
        );
      } else if (embedded) {
        activeBody = (
          <View
            collapsable={false}
            onLayout={(event) => handleEmbeddedPageLayout(activePage.id, event)}
          >
            {content}
          </View>
        );
      } else if (fillRemaining) {
        activeBody = (
          <View style={styles.feedHost} collapsable={false}>
            {content}
          </View>
        );
      } else {
        activeBody = <View collapsable={false}>{content}</View>;
      }
    }

    return (
      <View
        className="bg-page dark:bg-dk-page"
        style={fillRemaining ? styles.feedHost : undefined}
      >
        {chrome}
        <GestureDetector gesture={androidPan}>
          <Animated.View
            style={[fillRemaining ? styles.feedHost : undefined, slideStyle]}
            collapsable={false}
          >
            {activeBody}
          </Animated.View>
        </GestureDetector>
      </View>
    );
  }

  return (
    <View
      className="bg-page dark:bg-dk-page"
      style={isEmbeddedHeight ? undefined : styles.fill}
    >
      {chrome}
      <FillPagerView
        ref={pagerRef}
        style={isEmbeddedHeight ? { height: embeddedPagerHeight } : styles.fill}
        initialPage={activeIndex}
        scrollEnabled={isSectionActive && swipeEnabled}
        overdrag={false}
        offscreenPageLimit={lazy ? 1 : Math.max(pages.length - 1, 1)}
        onPageScroll={highlightIndex ? pagerHighlightScroll : handlePageScroll}
        onPageSelected={handlePageSelected}
        onPageScrollStateChanged={handlePageScrollStateChanged}
      >
        {renderedPages}
      </FillPagerView>

      {showPrevSectionStrip ? (
        <GestureDetector gesture={prevSectionPan}>
          <View
            style={styles.leftStrip}
            collapsable={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </GestureDetector>
      ) : null}

      {showProfileStrip ? (
        <GestureDetector gesture={profilePan}>
          <View
            style={styles.rightStrip}
            collapsable={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </GestureDetector>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  /** Remaining-height column under section chrome — minHeight:0 is required on Android Yoga. */
  feedHost: { flex: 1, minHeight: 0 },
  feedScroll: { flex: 1 },
  leftStrip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: EDGE_STRIP_WIDTH,
    zIndex: 20,
  },
  rightStrip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: EDGE_STRIP_WIDTH,
    zIndex: 20,
  },
});
