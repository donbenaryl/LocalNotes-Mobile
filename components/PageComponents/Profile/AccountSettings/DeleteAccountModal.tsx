import { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { Modal } from '@/components/ui/Modal';
import { TextInput } from '@/components/ui/TextInput';
import { canSubmitAccountDeletion, deleteAccountPasswordMode } from '@/utils/deleteAccount';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (password?: string) => void;
  isLoading?: boolean;
  hasPassword?: boolean;
}

export function DeleteAccountModal({
  visible,
  onClose,
  onConfirm,
  isLoading = false,
  hasPassword,
}: DeleteAccountModalProps) {
  const { t } = useTranslation();
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');

  // Clear the inputs when the modal closes (adjusted during render, not in an effect).
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (!visible) {
      setConfirmText('');
      setPassword('');
    }
  }

  const passwordMode = deleteAccountPasswordMode(hasPassword);
  const canConfirm = canSubmitAccountDeletion({ confirmText, password, hasPassword });

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('accountSettings.menu.deleteAccountTitle')}
      position="bottom"
    >
      <Text className="mb-4 font-geist text-sm text-gray-600 dark:text-dk-muted">
        {t('accountSettings.menu.deleteAccountMessage')}
      </Text>
      <TextInput
        label={t('accountSettings.menu.deleteAccountTypeLabel')}
        value={confirmText}
        onChangeText={setConfirmText}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!isLoading}
        containerClassName="mb-4"
        labelClassName="normal-case"
      />
      {passwordMode !== 'hidden' ? (
        <TextInput
          label={t('accountSettings.menu.deleteAccountPasswordLabel')}
          placeholder={t('accountSettings.menu.deleteAccountPasswordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isLoading}
          containerClassName="mb-2"
          labelClassName="normal-case"
        />
      ) : null}
      {passwordMode === 'optional' ? (
        <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted">
          {t('accountSettings.menu.deleteAccountPasswordHint')}
        </Text>
      ) : null}
      <View className="mt-4 flex-row gap-3">
        <LocalNotesButton
          label={t('accountSettings.menu.deleteAccountCancel')}
          onPress={onClose}
          variant="light"
          size="sm"
          disabled={isLoading}
          className="flex-1"
        />
        <LocalNotesButton
          label={t('accountSettings.menu.deleteAccountConfirm')}
          onPress={() => onConfirm(password)}
          variant="danger"
          size="sm"
          disabled={!canConfirm || isLoading}
          loading={isLoading}
          className="flex-1"
        />
      </View>
    </Modal>
  );
}
