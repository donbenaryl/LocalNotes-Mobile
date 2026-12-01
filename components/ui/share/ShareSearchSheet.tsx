import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { Modal } from '@/components/ui/Modal';
import {
  UserSearchInput,
  type ShareInfo,
} from '@/components/ui/UserSearchInput';
import type { searchUserDAO } from '@/http/account-api/types';

const SHEET_MAX_HEIGHT_RATIO = 0.9;

interface ShareSearchSheetProps {
  visible: boolean;
  onClose: () => void;
  shareInfo?: ShareInfo | null;
  selectedUsers: searchUserDAO[];
  onAddUser: (user: searchUserDAO) => void;
  onRemoveUser: (userId: string) => void;
  onSend: () => void;
  isSharing: boolean;
  canSend: boolean;
}

export function ShareSearchSheet({
  visible,
  onClose,
  shareInfo,
  selectedUsers,
  onAddUser,
  onRemoveUser,
  onSend,
  isSharing,
  canSend,
}: ShareSearchSheetProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('share.sheetTitle')}
      avoidKeyboard={false}
      sheetMaxHeightRatio={SHEET_MAX_HEIGHT_RATIO}
      sheetClassName="pb-6"
    >
      <View className="gap-4" style={{ flexShrink: 1, minHeight: 0 }}>
        <UserSearchInput
          selectedUsers={selectedUsers}
          onAddUser={onAddUser}
          onRemoveUser={onRemoveUser}
          shareInfo={shareInfo}
          className="gap-3"
          placeholderKey="share.searchPlaceholder"
          showSelectedLabel={false}
          selectionVariant="radio"
          resultsClassName="max-h-72"
        />
        <LocalNotesButton
          label={
            isSharing
              ? t('common.pleaseWait')
              : selectedUsers.length > 0
                ? t('share.submitWithCount', { count: selectedUsers.length })
                : t('share.submit')
          }
          onPress={onSend}
          variant="brand"
          disabled={selectedUsers.length === 0 || isSharing || !canSend}
        />
      </View>
    </Modal>
  );
}
