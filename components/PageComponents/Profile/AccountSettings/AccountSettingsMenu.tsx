import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppScrollView } from '@/components/ui/AppScrollView';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import {
  Bell,
  Building2,
  FileText,
  Globe,
  Headphones,
  Info,
  Link2,
  LogOut,
  MapPin,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
  UserRound,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { HomeLocationFormModal } from '@/components/PageComponents/Profile/HomeLocationFormModal';
import accountService from '@/http/account-api/account.services';
import type { Location as GeoLocation } from '@/http/list-api/types';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBiometricStore } from '@/stores/useBiometricStore';
import { useLocaleStore } from '@/stores/useLocaleStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useReviewConnections } from '@/hooks/useProfileReviews';
import { toast } from '@/components/ui/Toast';
import { useDeleteAccount } from '@/hooks/useDeleteAccount';
import { useDowngradeStatus } from '@/hooks/useDowngradeAccount';
import { hydrateUserProfile } from '@/services/authBootstrap';
import { formatDowngradeDate } from '@/utils/downgrade';
import { DELETE_CONFIRM_WORD } from '@/utils/deleteAccount';
import { performSessionCleanup } from '@/utils/sessionCleanup';
import { isBusinessAccountType } from '@/utils/businessAccount';
import { AccountSettingsCard } from './AccountSettingsCard';
import { DeleteAccountModal } from './DeleteAccountModal';
import { SettingsNavRow } from './SettingsNavRow';
import { SettingsSection } from './SettingsSection';
import { SettingsSwitchRow } from './SettingsSwitchRow';
import { SwitchToIndividualModal } from './SwitchToIndividualModal';
import { isBiometricHardwareAvailable } from '@/services/biometricAuth';

export default function AccountSettingsMenu() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate: deleteAccount, isPending: isDeletingAccount } = useDeleteAccount();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const authAccountType = useAuthStore((s) => s.accountType);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const locale = useLocaleStore((s) => s.locale);
  const loadPrefs = useAccountSettingsStore((s) => s.loadPrefs);
  const biometricEnabled = useBiometricStore((s) => s.enabled);
  const setBiometricEnabled = useBiometricStore((s) => s.setEnabled);
  const enableBiometricWithPrompt = useBiometricStore((s) => s.enableWithPrompt);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [downgradeModalVisible, setDowngradeModalVisible] = useState(false);
  const [homeLocationModalVisible, setHomeLocationModalVisible] = useState(false);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await accountService.fetchUser();
      return response.data?.data ?? null;
    },
  });

  const appVersion =
    Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';

  const appearanceValue =
    theme === 'dark'
      ? t('accountSettings.menu.appearanceDark')
      : t('accountSettings.menu.appearanceLight');

  const languageValue =
    locale === 'en' ? t('settings.english') : locale.toUpperCase();

  const homeCity = profile?.location?.city ?? '—';
  const homeLocationInitial: GeoLocation | null = profile?.location
    ? {
        city: profile.location.city,
        region: profile.location.region ?? '',
        country: profile.location.country,
        latitude: profile.location.latitude ?? 0,
        longitude: profile.location.longitude ?? 0,
        street_address: profile.location.street_address ?? null,
        postal_code: profile.location.postal_code ?? null,
      }
    : null;
  const personalityValue = profile?.personality_name ?? undefined;
  const accountType = profile?.account_type ?? authAccountType ?? undefined;
  const canClaimBusiness = isBusinessAccountType(accountType);
  const canConvertToBusiness = Boolean(accountType) && !canClaimBusiness;
  const canAddAnotherBusiness = canClaimBusiness;
  const { data: downgradeStatus } = useDowngradeStatus(canClaimBusiness);
  const isDowngradePending = downgradeStatus?.status === 'pending';
  const downgradeDate = formatDowngradeDate(downgradeStatus?.effective_date, locale);

  // A scheduled downgrade finishes server-side; bring the session up to date.
  const isSessionStale =
    profile?.account_type !== undefined &&
    !isBusinessAccountType(profile.account_type) &&
    isBusinessAccountType(authAccountType ?? undefined);
  useEffect(() => {
    if (isSessionStale) void hydrateUserProfile(queryClient);
  }, [isSessionStale, queryClient]);
  const { data: reviewConnections = [] } = useReviewConnections();
  const connectedSummary = reviewConnections
    .filter((p) => p.connected)
    .map((p) => {
      if (p.provider === 'google') return 'Google';
      if (p.provider === 'yelp') return 'Yelp';
      if (p.provider === 'amazon') return 'Amazon';
      return 'TripAdvisor';
    })
    .join(', ');

  const goEditProfile = () => {
    router.push('/(app)/(stack)/edit-profile');
  };

  const handleSignOut = async () => {
    await performSessionCleanup({
      removeProfileQuery: () => queryClient.removeQueries({ queryKey: ['profile'] }),
      clearAuth,
      setBiometricEnabled,
    });
    router.replace('/welcome');
  };

  const handleToggleAppearance = () => {
    void setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleToggleBiometric = async (value: boolean) => {
    if (!value) {
      await setBiometricEnabled(false);
      return;
    }

    const available = await isBiometricHardwareAvailable();
    if (!available) {
      toast.error(t('accountSettings.menu.biometricUnavailable'), {
        title: t('alerts.error'),
      });
      return;
    }

    const ok = await enableBiometricWithPrompt(t('faceSignIn.prompt'));
    if (!ok) {
      toast.error(t('accountSettings.menu.biometricEnableFailed'), {
        title: t('alerts.error'),
      });
    }
  };

  const handleConfirmDeleteAccount = (password?: string) => {
    deleteAccount(
      { confirmText: DELETE_CONFIRM_WORD, password },
      { onSuccess: () => setDeleteModalVisible(false) },
    );
  };

  return (
    <View className="flex-1 bg-page dark:bg-dk-page">
      <PageHeader
        title={t('accountSettings.title')}
        onBack={() => router.back()}
      />
      <AppScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-10 pt-4"
      >
        {profile ? <AccountSettingsCard profile={profile} /> : null}

        <SettingsSection title={t('accountSettings.sections.account')}>
          <SettingsNavRow
            icon={User}
            title={t('accountSettings.menu.editProfile')}
            subtitle={t('accountSettings.menu.editProfileSub')}
            onPress={goEditProfile}
          />
          <SettingsNavRow
            icon={Sparkles}
            title={t('accountSettings.menu.personality')}
            subtitle={t('accountSettings.menu.personalitySub')}
            value={personalityValue}
            onPress={() =>
              router.push({
                pathname: '/personality',
                params: { isRetake: 'true' },
              })
            }
          />
          <SettingsNavRow
            icon={MapPin}
            title={t('accountSettings.menu.homeCity')}
            subtitle={t('accountSettings.menu.homeCitySub')}
            value={homeCity}
            onPress={() => setHomeLocationModalVisible(true)}
            isLast
          />
        </SettingsSection>

        <SettingsSection title={t('accountSettings.sections.privacyVisibility')}>
          <SettingsNavRow
            icon={Shield}
            title={t('accountSettings.menu.privacyVisibility')}
            subtitle={t('accountSettings.menu.privacyVisibilitySub')}
            onPress={() =>
              router.push(
                '/(app)/(stack)/profile/account-settings/privacy-visibility',
              )
            }
            isLast
          />
        </SettingsSection>

        <SettingsSection title={t('accountSettings.sections.preferences')}>
          <SettingsNavRow
            icon={Bell}
            title={t('accountSettings.menu.notifications')}
            onPress={() =>
              router.push(
                '/(app)/(stack)/profile/account-settings/notifications',
              )
            }
          />
          <SettingsNavRow
            icon={Globe}
            title={t('accountSettings.menu.language')}
            value={languageValue}
            showChevron={false}
          />
          <SettingsNavRow
            icon={theme === 'dark' ? Sun : Moon}
            title={t('accountSettings.menu.appearance')}
            value={appearanceValue}
            onPress={handleToggleAppearance}
            showChevron={false}
          />
          <SettingsSwitchRow
            title={t('accountSettings.menu.biometricUnlock')}
            subtitle={t('accountSettings.menu.biometricUnlockSub')}
            value={biometricEnabled}
            onValueChange={(value) => void handleToggleBiometric(value)}
            isLast
          />
        </SettingsSection>

        <SettingsSection title={t('accountSettings.sections.connected')}>
          <SettingsNavRow
            icon={Link2}
            title={t('accountSettings.menu.connectedAccounts')}
            value={connectedSummary || undefined}
            onPress={() =>
              router.push(
                '/(app)/(stack)/profile/account-settings/connected-accounts',
              )
            }
            isLast={!canConvertToBusiness && !canAddAnotherBusiness && !canClaimBusiness}
          />
          {canConvertToBusiness ? (
            <SettingsNavRow
              icon={Building2}
              title={t('accountSettings.menu.convertToBusiness')}
              subtitle={t('accountSettings.menu.convertToBusinessSub')}
              onPress={() =>
                router.push('/(app)/(stack)/convert-to-business')
              }
              isLast
            />
          ) : null}
          {canAddAnotherBusiness ? (
            <SettingsNavRow
              icon={Building2}
              title={t('accountSettings.menu.addAnotherBusiness')}
              subtitle={t('accountSettings.menu.addAnotherBusinessSub')}
              onPress={() =>
                router.push('/(app)/(stack)/convert-to-business')
              }
              isLast={!canClaimBusiness}
            />
          ) : null}
          {canClaimBusiness ? (
            <SettingsNavRow
              icon={Building2}
              title={t('accountSettings.menu.claimBusiness')}
              subtitle={t('accountSettings.menu.claimBusinessSub')}
              onPress={() =>
                router.push('/(app)/(stack)/claim-business')
              }
            />
          ) : null}
          {canClaimBusiness ? (
            <SettingsNavRow
              icon={UserRound}
              title={t('accountSettings.downgrade.title')}
              subtitle={
                !isDowngradePending
                  ? t('accountSettings.downgrade.rowSub')
                  : downgradeDate
                    ? t('accountSettings.downgrade.rowPending', { date: downgradeDate })
                    : t('accountSettings.downgrade.rowPendingNoDate')
              }
              onPress={() => setDowngradeModalVisible(true)}
              isLast
            />
          ) : null}
        </SettingsSection>

        <SettingsSection title={t('accountSettings.sections.helpLegal')}>
          <SettingsNavRow
            icon={Headphones}
            title={t('accountSettings.menu.support')}
            subtitle={t('accountSettings.menu.supportSub')}
            onPress={() => router.push('/support')}
          />
          <SettingsNavRow
            icon={FileText}
            title={t('accountSettings.menu.termsPrivacy')}
            onPress={() => router.push('/terms')}
          />
          <SettingsNavRow
            icon={FileText}
            title={t('support.privacyPolicy')}
            onPress={() => router.push('/privacy-policy')}
          />
          <SettingsNavRow
            icon={FileText}
            title={t('support.communityGuidelines')}
            onPress={() => router.push('/community-guidelines')}
          />
          <SettingsNavRow
            icon={Info}
            title={t('accountSettings.menu.about')}
            value={`v${appVersion}`}
            showChevron={false}
            isLast
          />
        </SettingsSection>

        <SettingsSection title={t('accountSettings.sections.dangerZone')}>
          <SettingsNavRow
            icon={LogOut}
            title={t('accountSettings.menu.signOut')}
            onPress={() => void handleSignOut()}
          />
          <SettingsNavRow
            icon={Trash2}
            title={t('accountSettings.menu.deleteAccount')}
            subtitle={t('accountSettings.menu.deleteAccountSub')}
            danger
            onPress={() => setDeleteModalVisible(true)}
            isLast
          />
        </SettingsSection>
      </AppScrollView>

      <DeleteAccountModal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleConfirmDeleteAccount}
        isLoading={isDeletingAccount}
        hasPassword={profile?.has_password}
      />

      <SwitchToIndividualModal
        visible={downgradeModalVisible}
        onClose={() => setDowngradeModalVisible(false)}
        status={downgradeStatus}
        hasPassword={profile?.has_password}
      />

      <HomeLocationFormModal
        visible={homeLocationModalVisible}
        onClose={() => setHomeLocationModalVisible(false)}
        initialLocation={homeLocationInitial}
      />
    </View>
  );
}
