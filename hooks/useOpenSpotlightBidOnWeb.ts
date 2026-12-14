import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useOpenWebWithAuth } from '@/hooks/useOpenWebWithAuth';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useToastStore } from '@/stores/useToastStore';

/**
 * Opens the web Spotlight bid page. Bidding and payment live only on web —
 * never call Stripe or /checkout from mobile (Apple/Google IAP). See CLAUDE.md.
 */
export function useOpenSpotlightBidOnWeb() {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);
  const businessId = useBusinessStore((s) => s.businessId);
  const openWeb = useOpenWebWithAuth();

  return useCallback(async () => {
    const message = t('businessHome.promoteTab.spotlightOpenWebError');
    if (!businessId) {
      showToast({ type: 'error', message });
      return;
    }
    const opened = await openWeb('/business/spotlight');
    if (!opened) {
      showToast({ type: 'error', message });
    }
  }, [businessId, openWeb, showToast, t]);
}
