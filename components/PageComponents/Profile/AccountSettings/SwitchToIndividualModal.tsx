import { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { Modal } from '@/components/ui/Modal';
import { TextInput } from '@/components/ui/TextInput';
import { toast } from '@/components/ui/Toast';
import { useDowngradeAccount } from '@/hooks/useDowngradeAccount';
import { useOpenWebWithAuth } from '@/hooks/useOpenWebWithAuth';
import type { DowngradeStatusDAO } from '@/http/account-api/types';
import { buildDowngradeDTO, canSubmitDowngrade, formatDowngradeDate } from '@/utils/downgrade';

interface SwitchToIndividualModalProps {
  visible: boolean;
  onClose: () => void;
  status: DowngradeStatusDAO | undefined;
  hasPassword?: boolean;
}

export function SwitchToIndividualModal({
  visible,
  onClose,
  status,
  hasPassword,
}: SwitchToIndividualModalProps) {
  const { t, i18n } = useTranslation();
  const { request, withdraw } = useDowngradeAccount();
  const openWeb = useOpenWebWithAuth();
  const [password, setPassword] = useState('');

  // Clear the password when the modal closes (adjusted during render, not in an effect).
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (!visible) setPassword('');
  }

  const isPending = status?.status === 'pending';
  const isBusy = request.isPending || withdraw.isPending;
  const date = formatDowngradeDate(status?.effective_date, i18n.language);
  const items = status?.pending_items ?? [];
  const businesses = status?.businesses ?? [];
  const bodyClass = 'mb-3 font-geist text-sm text-gray-600 dark:text-dk-muted';

  const handleConfirm = () => {
    request.mutate(buildDowngradeDTO({ hasPassword, password }), { onSuccess: onClose });
  };

  const handleOpenBilling = async () => {
    const opened = await openWeb('/business/insights');
    if (!opened) toast.error(t('accountSettings.downgrade.openWebError'));
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('accountSettings.downgrade.title')}
      position="bottom"
    >
      {isPending ? (
        <Text className={bodyClass}>
          {date
            ? t('accountSettings.downgrade.pendingOn', { date })
            : t('accountSettings.downgrade.pendingNoDate')}
        </Text>
      ) : (
        <>
          <Text className={bodyClass}>{t('accountSettings.downgrade.message')}</Text>
          {businesses.length > 0 ? (
            <Text className={bodyClass}>
              {t('accountSettings.downgrade.unclaimed', { names: businesses.join(', ') })}
            </Text>
          ) : null}
          {items.length > 0 ? (
            <Text className={bodyClass}>
              {date
                ? t('accountSettings.downgrade.waitsUntil', { date })
                : t('accountSettings.downgrade.waitsNoDate')}
            </Text>
          ) : null}
        </>
      )}

      {items.map((item, index) => (
        <Text
          key={`${item.type}-${index}`}
          className="font-geist-semibold text-sm text-ink dark:text-dk-text"
        >
          • {item.name}
        </Text>
      ))}

      {!isPending && hasPassword ? (
        <TextInput
          label={t('accountSettings.downgrade.passwordLabel')}
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isBusy}
          containerClassName="mt-3"
          labelClassName="normal-case"
        />
      ) : null}

      {isPending ? (
        <View className="mt-4 gap-3">
          <LocalNotesButton
            label={t('accountSettings.downgrade.keep')}
            onPress={() => withdraw.mutate(undefined, { onSuccess: onClose })}
            variant="dark"
            size="sm"
            disabled={isBusy}
            loading={withdraw.isPending}
          />
          {/* Only the membership can be resumed on web; offers cannot. */}
          {items.some((item) => item.type === 'insights') ? (
            <LocalNotesButton
              label={t('accountSettings.downgrade.manageBilling')}
              onPress={() => void handleOpenBilling()}
              variant="light"
              size="sm"
              disabled={isBusy}
            />
          ) : null}
        </View>
      ) : (
        <View className="mt-4 flex-row gap-3">
          <LocalNotesButton
            label={t('common.cancel')}
            onPress={onClose}
            variant="light"
            size="sm"
            disabled={isBusy}
            className="flex-1"
          />
          <LocalNotesButton
            label={t('accountSettings.downgrade.confirm')}
            onPress={handleConfirm}
            variant="danger"
            size="sm"
            disabled={!status || !canSubmitDowngrade({ hasPassword, password }) || isBusy}
            loading={request.isPending}
            className="flex-1"
          />
        </View>
      )}
    </Modal>
  );
}
