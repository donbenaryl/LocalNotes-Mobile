import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useOpenWebWithAuth } from '@/hooks/useOpenWebWithAuth';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useToastStore } from '@/stores/useToastStore';
import { buildCreateOfferUrl, type OfferPrefill } from '@/utils/offerPrefill';

/**
 * Opens the web create-offer page in the browser. Paid offer publishing must
 * never run inside the mobile app (Apple/Google IAP). See CLAUDE.md.
 */
export function useOpenCreateOfferOnWeb() {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);
  const businessId = useBusinessStore((s) => s.businessId);
  const openWeb = useOpenWebWithAuth();

  return useCallback(async (prefill?: OfferPrefill | null) => {
    if (!businessId) {
      showToast({
        type: 'error',
        message: t('offerForm.validation.businessRequired'),
      });
      return;
    }

    const path = buildCreateOfferUrl('/business/offers/new', prefill);
    const opened = await openWeb(path);
    if (!opened) {
      showToast({ type: 'error', message: t('offerForm.error') });
    }
  }, [businessId, openWeb, showToast, t]);
}
