import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { useRouter, usePathname, useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Bookmark, Search, Plus, Sparkles } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { brandColor } from '@/constants/colors';
import {
  FOOTER_BAR_HEIGHT,
  FOOTER_BOTTOM_OVERHANG,
  FOOTER_MIN_INSET,
} from '@/constants/layout';
import { usePickModalStore } from '@/stores/usePickModalStore';
import { useFabMenuStore } from '@/stores/useFabMenuStore';
import { useListFormStore } from '@/stores/useListFormStore';
import { useSectionRouteStore } from '@/stores/useSectionRouteStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBusinessStore } from '@/stores/useBusinessStore';
import {
  getSectionId,
  SECTION_ENTRY_HREF,
  type SectionId,
} from '@/constants/swipeNavigation';
import { navigateToSection } from '@/utils/navigateToSection';
import { isFooterShown, shouldPublishFooterState } from '@/utils/footerVisibility';
import { isBusinessAccountType } from '@/utils/businessAccount';
import type { DropDownOption } from '@/components/ui/DropDown';
import { FloatingActionButtons } from '@/components/ui/layout/FloatingActionButtons';
import { useOpenCreateOfferOnWeb } from '@/hooks/useOpenCreateOfferOnWeb';

const INACTIVE_LIGHT = '#4B5563';
const INACTIVE_DARK = '#D1D5DB';

interface FooterTab {
  id: SectionId;
  label: string;
  Icon: LucideIcon;
}

/**
 * Sections in SECTION_ORDER sequence, so left-to-right in the bar matches the
 * forward direction of the swipe ring. Destinations come from
 * SECTION_ENTRY_HREF / lastHrefBySection — never hardcode a route here.
 */
const TABS: readonly (FooterTab | null)[] = [
  { id: 'home', label: 'Home', Icon: LayoutGrid },
  { id: 'smart-pick', label: 'Smart Picks', Icon: Sparkles },
  null,
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'search', label: 'Search', Icon: Search },
];

const FAB_SHADOW = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  android: { elevation: 8 },
  default: {},
});

const BAR_SHADOW = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
  },
  android: { elevation: 10 },
  default: {},
});

export function GuardedFooter() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const router = useRouter();
  const pathname = usePathname();
  const isFocused = useIsFocused();
  const isDark = colorScheme === 'dark';
  const inactiveColor = isDark ? INACTIVE_DARK : INACTIVE_LIGHT;
  const activeColor = brandColor(isDark);
  const openPickModal = usePickModalStore((s) => s.open);
  const [isCreatePickerOpen, setIsCreatePickerOpen] = useState(false);
  // Close the "+" menu when a stack screen covers the tabs (adjust state in render).
  if (!isFocused && isCreatePickerOpen) {
    setIsCreatePickerOpen(false);
  }
  const storeSection = useSectionRouteStore((s) => s.activeSection);
  const requestSection = useSectionRouteStore((s) => s.requestSection);
  const resetSectionTab = useSectionRouteStore((s) => s.resetSectionTab);
  const accountType = useAuthStore((s) => s.accountType);
  const businessId = useBusinessStore((s) => s.businessId);
  const openCreateOfferOnWeb = useOpenCreateOfferOnWeb();
  const canCreateOffer =
    isBusinessAccountType(accountType ?? undefined) && Boolean(businessId);

  const createOptions = useMemo((): DropDownOption[] => {
    const options: DropDownOption[] = [
      { value: 'pick', label: t('common.createPick') },
      { value: 'list', label: t('common.createList') },
      { value: 'list-drafts', label: t('common.listDrafts') },
    ];
    if (canCreateOffer) {
      options.push({
        value: 'offer',
        label: t('businessHome.buttons.createOffer'),
      });
    }
    return options;
  }, [canCreateOffer, t]);

  // Optimistic: set on the tap/swipe itself. pathname is only the first-frame
  // fallback, before any navigation has resolved.
  const activeSection = storeSection ?? getSectionId(pathname);
  const bottomInset = Math.max(insets.bottom, FOOTER_MIN_INSET);

  const handleCreateOptionSelect = (value: string) => {
    if (value === 'pick') {
      openPickModal();
      return;
    }
    if (value === 'offer') {
      void openCreateOfferOnWeb();
      return;
    }
    if (value === 'list-drafts') {
      // Same hand-off as a footer tab press, but always land on Drafts.
      if (activeSection === 'saved') {
        resetSectionTab('saved');
        requestAnimationFrame(() =>
          router.navigate(SECTION_ENTRY_HREF.saved),
        );
        return;
      }
      requestSection('saved');
      requestAnimationFrame(() =>
        navigateToSection(router, 'saved', { forceEntry: true }),
      );
      return;
    }
    const { resetCreate, isDirty } = useListFormStore.getState();
    if (!isDirty('create')) {
      resetCreate();
    }
    router.push('/(app)/(stack)/lists/new' as never);
  };

  // Keep-alive Tabs: navigate (never replace) so section shells stay mounted.
  // The store write lands this frame; the router call is deferred a frame so
  // its commit can't batch with — and so delay — the highlight.
  const handleTabPress = useCallback(
    (to: SectionId) => {
      setIsCreatePickerOpen(false);
      // Re-tap active section → section root (Facebook "tap again to root").
      // Sub-tabs are not in the URL, so the section resets itself off the token.
      if (activeSection === to) {
        resetSectionTab(to);
        requestAnimationFrame(() => router.navigate(SECTION_ENTRY_HREF[to]));
        return;
      }

      requestSection(to);
      requestAnimationFrame(() => navigateToSection(router, to));
    },
    [activeSection, requestSection, resetSectionTab, router],
  );

  const isFooterHidden = activeSection === 'search';
  const setFabFooterVisible = useFabMenuStore((s) => s.setFooterVisible);
  const setFabMenuOpen = useFabMenuStore((s) => s.setMenuOpen);

  // (tabs) stays mounted under pushed stack screens (profile, edit-profile, …),
  // so publish "visible" only while it is focused or toasts misplace themselves.
  const footerShown = isFooterShown({ isFocused, isFooterHidden });

  // Stack screens (e.g. collection detail) render their own footer; only the
  // instance on the focused screen may publish, or the covered one clobbers it.
  const canPublish = shouldPublishFooterState({ isFocused });

  useEffect(() => {
    if (!canPublish) return;
    setFabFooterVisible(footerShown);
    return () => setFabFooterVisible(false);
  }, [canPublish, footerShown, setFabFooterVisible]);

  useEffect(() => {
    if (!canPublish) return;
    setFabMenuOpen(isCreatePickerOpen && footerShown);
    return () => setFabMenuOpen(false);
  }, [canPublish, isCreatePickerOpen, footerShown, setFabMenuOpen]);

  if (isFooterHidden) return null;

  return (
    <View
      className="absolute left-0 right-0 z-10 items-center px-4"
      style={{ bottom: -FOOTER_BOTTOM_OVERHANG, paddingBottom: bottomInset }}
      pointerEvents="box-none"
    >
      <View className="relative w-full max-w-md">
        <FloatingActionButtons
          visible={isCreatePickerOpen}
          options={createOptions}
          onSelect={handleCreateOptionSelect}
          onClose={() => setIsCreatePickerOpen(false)}
        />
        <View
          className="absolute top-2 left-0 right-0 z-20 items-center"
          pointerEvents="box-none"
        >
          <TouchableOpacity
            onPress={() => setIsCreatePickerOpen((open) => !open)}
            className="h-16 w-16 items-center justify-center rounded-full border-[3px] border-page bg-brand cursor-pointer dark:border-black dark:bg-[#F5F2EA] relative -top-5"
            style={FAB_SHADOW}
          >
            <Plus
              size={26}
              color={isDark ? '#1A1816' : 'white'}
              strokeWidth={2.5}
            />
          </TouchableOpacity>
        </View>

        <View
          className="w-full flex-row items-center rounded-full border border-gray-200/90 bg-page/95 dark:border-dk-border/90 dark:bg-dk-card"
     
          style={[{ height: FOOTER_BAR_HEIGHT }, BAR_SHADOW]}
        >
          {TABS.map((tab) => {
            if (tab === null) {
              return <View key="fab-spacer" className="flex-1" />;
            }

            const isActive = activeSection === tab.id;
            const iconColor = isActive ? activeColor : inactiveColor;

            return (
              <TouchableOpacity
                key={tab.id}
                className="min-w-0 flex-1 items-center justify-center cursor-pointer"
                onPress={() => handleTabPress(tab.id)}
              >
                <View
                  className={`items-center justify-center rounded-full px-3 py-1.5`}
                >
                  <tab.Icon
                    size={22}
                    color={iconColor}
                    strokeWidth={isActive ? 2.25 : 1.75}
                  />
                  <Text
                    className={`mt-0.5 text-[10px] font-geist ${
                      isActive ? 'text-brand dark:text-dk-text' : 'text-gray-600 dark:text-dk-body'
                    }`}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

    </View>
  );
}
