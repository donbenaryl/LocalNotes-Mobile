import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useOpenWebWithAuth } from '@/hooks/useOpenWebWithAuth';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useToastStore } from '@/stores/useToastStore';

/**
 * Opens the web Business Insights membership page in the browser.
 * Prices and payment live only on web — never call Stripe or /checkout from
 * the mobile app (Apple/Google IAP). See CLAUDE.md.
 */
export function useOpenBusinessInsightsOnWeb() {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);
  const businessId = useBusinessStore((s) => s.businessId);
  const selectedBranchId = useBusinessStore((s) => s.selectedBranchId);
  const openWeb = useOpenWebWithAuth();

  return useCallback(async () => {
    if (!businessId) {
      showToast({
        type: 'error',
        message: t('businessHome.upsell.openWebError'),
      });
      return;
    }

    // Web preselects this branch when it is eligible (ignored otherwise).
    const query = selectedBranchId ? `?branch=${encodeURIComponent(selectedBranchId)}` : '';
    const opened = await openWeb(`/business/insights${query}`);
    if (!opened) {
      showToast({ type: 'error', message: t('businessHome.upsell.openWebError') });
    }
  }, [businessId, openWeb, selectedBranchId, showToast, t]);
}
