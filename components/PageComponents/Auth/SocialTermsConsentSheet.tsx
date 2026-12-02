import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/Modal';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { TermsConsent } from './TermsConsent';

type SocialProvider = 'google' | 'apple';

interface SocialTermsConsentSheetProps {
  visible: boolean;
  provider: SocialProvider | null;
  onClose: () => void;
  onContinue: (provider: SocialProvider) => void;
}

export function SocialTermsConsentSheet({
  visible,
  provider,
  onClose,
  onContinue,
}: SocialTermsConsentSheetProps) {
  const { t } = useTranslation();
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (!visible) {
      setAgreed(false);
    }
  }, [visible]);

  function handleContinue() {
    if (!provider || !agreed) return;
    onContinue(provider);
  }

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('auth.consent.socialSheetTitle')}
      position="bottom"
    >
      <Text className="font-geist text-sm leading-5 text-gray-600 dark:text-dk-muted mb-4">
        {t('auth.consent.socialSheetBody', {
          provider: provider === 'apple' ? 'Apple' : 'Google',
        })}
      </Text>

      <TermsConsent agreed={agreed} onChange={setAgreed} className="mb-6" />

      <View className="gap-3">
        <LocalNotesButton
          label={
            provider === 'apple'
              ? t('auth.consent.continueWithApple')
              : t('auth.consent.continueWithGoogle')
          }
          onPress={handleContinue}
          variant="dark"
          disabled={!agreed || !provider}
        />
        <LocalNotesButton
          label={t('common.cancel')}
          onPress={onClose}
          variant="light"
        />
      </View>
    </Modal>
  );
}
