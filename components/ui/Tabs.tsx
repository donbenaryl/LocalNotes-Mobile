import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useColorScheme } from 'nativewind';
import { BRAND, BRAND_ON_DARK } from '@/constants/colors';
import { cn } from '@/utils/cn';
import { formatTabBadge } from '@/utils/tabBadge';

export interface TabItem {
  id: string;
  label: string;
  /** Optional trailing count; Tabs wraps it as "(N)" in smaller text. */
  stat?: string | number;
  icon?: LucideIcon;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
  textClassName?: string;
  /** When set, active chrome follows this UI-thread index instead of `activeTab`. */
  highlightIndex?: SharedValue<number>;
  /**
   * Share the row evenly: each tab is flex-1, label centered,
   * and the active underline spans the full tab width.
   */
  equalWidth?: boolean;
  /** Render the stat as a badge at the top-right of the label instead of inline. */
  statBadge?: boolean;
}

const MUTED_ICON = '#6B7280';
/** Active underline in dark mode — matches the static `dark:border-dk-body`. */
const DK_BODY = '#CFC7BB';

/** Absolute badges get no intrinsic width from Yoga, so size them explicitly. */
function badgeBox(badge: string) {
  const width = Math.max(16, badge.length * 7 + 6);
  return { width, right: -(width - 4), top: -5 } as const;
}

function tabItemClassName(
  equalWidth: boolean,
  isActive?: boolean,
  statBadge?: boolean,
) {
  return cn(
    'flex-row items-center gap-2 border-b-2 pb-2',
    statBadge && 'pt-2',
    equalWidth
      ? 'flex-1 justify-center px-1'
      : 'relative mr-4 cursor-pointer px-1 pr-4',
    // Animated path sets border color via style; static path uses isActive.
    isActive === true && 'border-brand dark:border-dk-body',
    isActive === false && 'border-transparent',
  );
}

function AnimatedTabButton({
  tab,
  index,
  highlightIndex,
  onTabChange,
  textClassName,
  activeTextColor,
  activeBorderColor,
  inactiveTextColor,
  equalWidth,
  statBadge,
}: {
  tab: TabItem;
  index: number;
  highlightIndex: SharedValue<number>;
  onTabChange: (tabId: string) => void;
  textClassName?: string;
  activeTextColor: string;
  activeBorderColor: string;
  inactiveTextColor: string;
  equalWidth: boolean;
  statBadge: boolean;
}) {
  const Icon = tab.icon;
  const badge = formatTabBadge(tab.stat);

  // Highlight on a successful tap only (still on the UI thread): writing it in
  // onBegin left the wrong tab lit when the touch became a tab-bar scroll.
  const tap = Gesture.Tap().onEnd((_event, success) => {
    'worklet';
    if (success) {
      highlightIndex.set(index);
      runOnJS(onTabChange)(tab.id);
    }
  });

  const borderStyle = useAnimatedStyle(() => ({
    borderBottomColor:
      highlightIndex.value === index ? activeBorderColor : 'transparent',
  }));

  const activeIconStyle = useAnimatedStyle(() => ({
    opacity: highlightIndex.value === index ? 1 : 0,
  }));

  const inactiveIconStyle = useAnimatedStyle(() => ({
    opacity: highlightIndex.value === index ? 0 : 1,
  }));

  const activeTextStyle = useAnimatedStyle(() => ({
    opacity: highlightIndex.value === index ? 1 : 0,
  }));

  const inactiveTextStyle = useAnimatedStyle(() => ({
    opacity: highlightIndex.value === index ? 0 : 1,
  }));

  return (
    <GestureDetector gesture={tap}>
      <Animated.View
        style={borderStyle}
        className={tabItemClassName(equalWidth, undefined, statBadge)}
      >
        {Icon ? (
          <View className="h-3 w-3">
            <Animated.View
              style={activeIconStyle}
              className="absolute inset-0 items-center justify-center"
            >
              <Icon size={12} color={activeTextColor} />
            </Animated.View>
            <Animated.View
              style={inactiveIconStyle}
              className="absolute inset-0 items-center justify-center"
            >
              <Icon size={12} color={MUTED_ICON} />
            </Animated.View>
          </View>
        ) : null}
        <View className={statBadge ? undefined : 'flex-row items-baseline gap-1'}>
          <View>
            <Animated.Text
              style={[{ color: activeTextColor }, activeTextStyle]}
              className={`${textClassName ?? ''} font-geist-bold`}
            >
              {tab.label}
            </Animated.Text>
            <Animated.Text
              style={[
                { color: inactiveTextColor },
                inactiveTextStyle,
                { position: 'absolute', left: 0, top: 0 },
              ]}
              className={`${textClassName ?? ''} font-geist-semibold`}
            >
              {tab.label}
            </Animated.Text>
          </View>
          {badge ? (
            statBadge ? (
              <View className="absolute h-[14px]" style={badgeBox(badge)}>
                <Animated.View
                  style={[{ backgroundColor: activeTextColor }, activeTextStyle]}
                  className="items-center rounded-full"
                >
                  <Text numberOfLines={1} className="font-geist-bold text-[10px] leading-[14px] text-white dark:text-dk-page">
                    {badge}
                  </Text>
                </Animated.View>
                <Animated.View
                  style={[inactiveTextStyle, { position: 'absolute', left: 0, right: 0, top: 0 }]}
                  className="items-center rounded-full bg-gray-100 dark:bg-dk-card"
                >
                  <Text numberOfLines={1} className="font-geist-semibold text-[10px] leading-[14px] text-gray-500 dark:text-dk-muted">
                    {badge}
                  </Text>
                </Animated.View>
              </View>
            ) : (
              <View>
                <Animated.Text
                  style={[{ color: activeTextColor }, activeTextStyle]}
                  className="font-geist-bold text-[10px] leading-[14px]"
                >
                  {`(${badge})`}
                </Animated.Text>
                <Animated.Text
                  style={[
                    { color: inactiveTextColor },
                    inactiveTextStyle,
                    { position: 'absolute', left: 0, top: 0 },
                  ]}
                  className="font-geist-semibold text-[10px] leading-[14px]"
                >
                  {`(${badge})`}
                </Animated.Text>
              </View>
            )
          ) : null}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export function Tabs({
  tabs,
  activeTab,
  onTabChange,
  className,
  textClassName,
  highlightIndex,
  equalWidth = false,
  statBadge = false,
}: TabsProps) {
  const { colorScheme } = useColorScheme();
  // Equal-width mode matches segmented controls: brand for active label.
  const activeTextColor = equalWidth
    ? colorScheme === 'dark'
      ? BRAND_ON_DARK
      : BRAND
    : colorScheme === 'dark'
      ? BRAND_ON_DARK
      : BRAND;
  const inactiveTextColor = colorScheme === 'dark' ? '#A79E92' : '#6C727F';
  const activeBorderColor = colorScheme === 'dark' ? DK_BODY : BRAND;

  const items = highlightIndex
    ? tabs.map((tab, index) => (
        <AnimatedTabButton
          key={tab.id}
          tab={tab}
          index={index}
          highlightIndex={highlightIndex}
          onTabChange={onTabChange}
          textClassName={textClassName}
          activeTextColor={activeTextColor}
          activeBorderColor={activeBorderColor}
          inactiveTextColor={inactiveTextColor}
          equalWidth={equalWidth}
          statBadge={statBadge}
        />
      ))
    : tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        const badge = formatTabBadge(tab.stat);
        return (
          <TouchableOpacity
            activeOpacity={0.6}
            key={tab.id}
            onPress={() => onTabChange(tab.id)}
            className={tabItemClassName(equalWidth, isActive, statBadge)}
          >
            {Icon ? (
              <Icon size={12} color={isActive ? activeTextColor : MUTED_ICON} />
            ) : null}
            <View className={statBadge ? undefined : 'flex-row items-baseline gap-1'}>
              <Text
                className={cn(
                  textClassName,
                  isActive
                    ? equalWidth
                      ? 'font-geist-bold text-brand dark:text-dk-text'
                      : 'font-geist-bold text-ink dark:text-dk-text'
                    : 'font-geist-semibold text-gray-500 dark:text-dk-muted',
                )}
              >
                {tab.label}
              </Text>
              {badge ? (
                statBadge ? (
                  <View
                    style={[
                      badgeBox(badge),
                      isActive ? { backgroundColor: activeTextColor } : undefined,
                    ]}
                    className={cn(
                      'absolute h-[14px] items-center rounded-full',
                      !isActive && 'bg-gray-100 dark:bg-dk-card',
                    )}
                  >
                    <Text
                      numberOfLines={1}
                      className={cn(
                        'text-[10px] leading-[14px]',
                        isActive
                          ? 'font-geist-bold text-white dark:text-dk-page'
                          : 'font-geist-semibold text-gray-500 dark:text-dk-muted',
                      )}
                    >
                      {badge}
                    </Text>
                  </View>
                ) : (
                  <Text
                    className={cn(
                      'text-[10px] leading-[14px]',
                      isActive
                        ? equalWidth
                          ? 'font-geist-bold text-brand dark:text-dk-text'
                          : 'font-geist-bold text-ink dark:text-dk-text'
                        : 'font-geist-semibold text-gray-500 dark:text-dk-muted',
                    )}
                  >
                    {`(${badge})`}
                  </Text>
                )
              ) : null}
            </View>
          </TouchableOpacity>
        );
      });

  return (
    <View
      className={cn(
        'border-b border-gray-200 dark:border-dk-border',
        className,
      )}
    >
      {equalWidth ? (
        <View className="flex-row">{items}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {items}
        </ScrollView>
      )}
    </View>
  );
}
