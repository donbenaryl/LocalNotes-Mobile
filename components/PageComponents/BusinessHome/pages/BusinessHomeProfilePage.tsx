import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'nativewind';
import { ChevronDown } from 'lucide-react-native';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { AppScrollView } from '@/components/ui/AppScrollView';
import { AppRefreshControl } from '@/components/ui/AppRefreshControl';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { BusinessHomeTopline, type BusinessHomeToplineProps } from '../BusinessHomeTopline';
import { BusinessSwitcherSheet } from '../sheets/BusinessSwitcherSheet';
import { AlertsSection } from '../sections/AlertsSection';
import { ActiveOffersList } from '../sections/ActiveOffersList';
import { DatePicker } from '@/components/ui/DatePicker';
import { SectionHeading } from '../ui/SectionHeading';
import { ThankYouContent } from '@/components/PageComponents/ThankYou/ThankYouContent';
import { useOpenCreateOfferOnWeb } from '@/hooks/useOpenCreateOfferOnWeb';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useOpenBusinessInsightsOnWeb } from '@/hooks/useOpenBusinessInsightsOnWeb';
import type { InsightsMembershipStatus } from '@/http/business-api/types';
import { resolveImageUrl } from '@/utils/httpHelpers';
import type { BusinessHomeTopTabId } from '../navigation';
import type { BusinessHomeSheetId } from '../sheets/types';
import { BusinessInsightsSections } from '../sections/BusinessInsightsSections';

/** Reveal sticky tabs when in-flow tabs are almost off-screen (matches home). */
const REVEAL_SLACK_PX = 8;
/** Hide hysteresis band — same gap as SectionTabsScrollLayout. */
const HIDE_SLACK_PX = 40;

interface BusinessHomeProfilePageProps {
  businessName: string;
  businessLogo?: string | null;
  locationName: string;
  managerName: string;
  roleLabel: string;
  topline: BusinessHomeToplineProps;
  periodLabel: string;
  dateFrom: string;
  dateTo: string;
  onDateRangeChange: (range: { dateFrom: string; dateTo: string }) => void;
  isPaidMember: boolean;
  membershipStatus?: InsightsMembershipStatus | null;
  isRefetching: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onToggleMembership?: () => void;
  onOpenSheet: (id: BusinessHomeSheetId) => void;
  onOpenFullInsights: () => void;
  onOpenCampaign: () => void;
  onOpenCustomers: () => void;
  /** Top tab to open on first render; defaults to `insights`. */
  initialTab?: BusinessHomeTopTabId;
}

export function BusinessHomeProfilePage({
  initialTab = 'insights',
  businessName,
  businessLogo,
  locationName,
  managerName,
  roleLabel,
  topline,
  periodLabel,
  dateFrom,
  dateTo,
  onDateRangeChange,
  isPaidMember,
  membershipStatus,
  isRefetching,
  onRefresh,
  onBack,
  onToggleMembership,
  onOpenSheet,
  onOpenFullInsights,
  onOpenCampaign,
  onOpenCustomers,
}: BusinessHomeProfilePageProps) {
  const { t } = useTranslation();
  const businessId = useBusinessStore((s) => s.businessId);
  const { colorScheme } = useColorScheme();
  const openCreateOfferOnWeb = useOpenCreateOfferOnWeb();
  const openInsightsOnWeb = useOpenBusinessInsightsOnWeb();
  const [activeTab, setActiveTab] = useState<BusinessHomeTopTabId>(initialTab);
  const [switcherVisible, setSwitcherVisible] = useState(false);
  const [stickyTabsVisible, setStickyTabsVisible] = useState(false);
  const tabsYRef = useRef(0);
  const stickyVisibleRef = useRef(false);
  const chevronColor = colorScheme === 'dark' ? '#A79E92' : '#6C727F';
  const logoUri = resolveImageUrl(businessLogo);
  const initialLetter = businessName.trim().charAt(0).toUpperCase() || '?';

  const tabs = useMemo<TabItem[]>(
    () => [
      { id: 'insights', label: t('businessHome.tabs.insights') },
      { id: 'campaigns', label: t('businessHome.tabs.campaigns') },
      { id: 'alerts', label: t('businessHome.tabs.alerts') },
      { id: 'thankYou', label: t('businessHome.tabs.thankYou') },
    ],
    [t],
  );

  const handleTabChange = useCallback((id: string) => {
    setActiveTab(id as BusinessHomeTopTabId);
  }, []);

  const handleTabsLayout = useCallback((event: LayoutChangeEvent) => {
    tabsYRef.current = event.nativeEvent.layout.y;
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const tabsY = tabsYRef.current;
      if (tabsY <= 0) return;

      const revealAt = tabsY - REVEAL_SLACK_PX;
      const hideAt = tabsY - HIDE_SLACK_PX;
      let nextVisible = stickyVisibleRef.current;

      if (y > revealAt) {
        nextVisible = true;
      } else if (y < hideAt) {
        nextVisible = false;
      }

      if (stickyVisibleRef.current !== nextVisible) {
        stickyVisibleRef.current = nextVisible;
        setStickyTabsVisible(nextVisible);
      }
    },
    [],
  );

  return (
    <View style={styles.fill} className="bg-page dark:bg-dk-page">
      <PageHeader title="" onBack={onBack} borderless />

      <View style={styles.scrollHost}>
        <AppScrollView
          style={styles.fill}
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-24"
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          refreshControl={
            Platform.OS === 'android' ? undefined : (
              <AppRefreshControl refreshing={isRefetching} onRefresh={onRefresh} />
            )
          }
        >
          {/* Business Info */}
          <View className="px-4">
            <View className="mb-2 h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-brand">
              {logoUri ? (
                <Image
                  source={{ uri: logoUri }}
                  accessibilityLabel={businessName}
                  className="h-full w-full"
                />
              ) : (
                <Text className="font-geist-extrabold text-2xl text-white">
                  {initialLetter}
                </Text>
              )}
            </View>
            <Text className="font-geist-bold text-3xl text-ink dark:text-dk-text">
              {businessName}
            </Text>
            <Pressable
              onPress={() => setSwitcherVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={
                locationName ? `${businessName}, ${locationName}` : businessName
              }
              className="flex-row items-center self-start border-b border-dashed border-gray-500 dark:border-dk-muted"
            >
              {locationName ? (
                <>
                  <Text className="font-geist-semibold text-sm leading-[16px] text-gray-500 dark:text-dk-muted">
                    {locationName}
                  </Text>
                  <ChevronDown size={11} color={chevronColor} strokeWidth={2.4} />
                </>
              ) : (
                <Text className="font-geist-semibold text-sm leading-[16px] text-gray-500 dark:text-dk-muted">
                  {t('businessHome.switcher.locations')}
                </Text>
              )}
            </Pressable>
            <Pressable
              onLongPress={__DEV__ ? onToggleMembership : undefined}
              accessibilityRole="text"
            >
              <Text className="mt-0.5 font-geist-semibold text-sm text-gray-500 dark:text-dk-muted">
                {t('businessHome.managingAs', {
                  name: managerName,
                  role: roleLabel,
                })}
              </Text>
            </Pressable>
          </View>

          {membershipStatus === 'past_due' ? (
            <View className="mx-4 mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-900/20">
              <Text className="font-geist-semibold text-[13px] text-ink dark:text-dk-text">
                {t('businessHome.pastDue.title')}
              </Text>
              <Text className="mt-1 font-geist text-[12px] leading-[1.5] text-gray-600 dark:text-dk-body">
                {t('businessHome.pastDue.body')}
              </Text>
              <View className="mt-2 self-start">
                <LocalNotesButton
                  label={t('businessHome.pastDue.cta')}
                  onPress={() => void openInsightsOnWeb()}
                  variant="dark"
                  size="sm"
                  isWidthFull={false}
                />
              </View>
            </View>
          ) : null}

          <View onLayout={handleTabsLayout}>
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              className="mx-4 mt-6"
            />
          </View>

          {activeTab === 'insights' ? (
            <View className="pt-2">
              <View className="px-4">
                <View className="self-end">
                  <DatePicker
                    mode="range"
                    dateFrom={dateFrom}
                    dateTo={dateTo}
                    displayValue={periodLabel}
                    onChange={onDateRangeChange}
                  />
                </View>
              </View>
              <BusinessHomeTopline
                {...topline}
                businessId={businessId}
                dateFrom={dateFrom}
                dateTo={dateTo}
              />
              <BusinessInsightsSections
                isPaidMember={isPaidMember}
                dateFrom={dateFrom}
                dateTo={dateTo}
                topline={topline}
              />
              <View className="mt-3 px-4">
                <LocalNotesButton
                  label={t('businessHome.openFullInsights')}
                  onPress={onOpenFullInsights}
                  variant="dark"
                  size="sm"
                />
              </View>
            </View>
          ) : null}

          {activeTab === 'campaigns' ? (
            <View className="pt-1">
              <SectionHeading title={t('businessHome.campaignsTab.active')} />
              <ActiveOffersList />
              <View className="px-4 pb-2">
                <LocalNotesButton
                  label={t('businessHome.buttons.createOffer')}
                  onPress={() => void openCreateOfferOnWeb()}
                  variant="brand"
                  size="sm"
                />
              </View>
            </View>
          ) : null}

          {activeTab === 'alerts' ? (
            <View className="pt-1">
              <AlertsSection
                isPaidMember={isPaidMember}
                onOpenCustomers={onOpenCustomers}
                onOpenCampaign={onOpenCampaign}
              />
            </View>
          ) : null}

          {activeTab === 'thankYou' ? <ThankYouContent embedded /> : null}
        </AppScrollView>

        {stickyTabsVisible ? (
          <View style={styles.stickyHost} pointerEvents="box-none">
            <View className="bg-page/95 px-4 pt-2 dark:bg-dk-page/95">
              <Tabs
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={handleTabChange}
              />
            </View>
          </View>
        ) : null}
      </View>

      <BusinessSwitcherSheet
        visible={switcherVisible}
        onClose={() => setSwitcherVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrollHost: {
    flex: 1,
    minHeight: 0,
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
