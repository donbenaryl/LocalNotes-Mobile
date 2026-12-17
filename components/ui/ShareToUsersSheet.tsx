import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ellipsis, Link2, MessageCircle, Search } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useColorScheme } from 'nativewind';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import type { ShareInfo } from '@/components/ui/UserSearchInput';
import {
  ShareAppsRow,
  type ShareAppItem,
} from '@/components/ui/share/ShareAppsRow';
import {
  FacebookGlyph,
  InstagramGlyph,
  MessengerGlyph,
  SHARE_BRAND_COLORS,
  WhatsAppGlyph,
  XGlyph,
} from '@/components/ui/share/ShareBrandIcons';
import { ShareSearchSheet } from '@/components/ui/share/ShareSearchSheet';
import { ShareUserRow } from '@/components/ui/share/ShareUserRow';
import accountService from '@/http/account-api/account.services';
import type { searchUserDAO } from '@/http/account-api/types';
import businessService from '@/http/business-api/business.service';
import { getWebAppUrl } from '@/http/environment.config';
import collectionService from '@/http/collection-api/collection.service';
import listService from '@/http/list-api/list.service';
import notesService from '@/http/notes-api/notes.service';
import { useShareRecipients } from '@/hooks/useShareRecipients';
import { useAuthStore } from '@/stores/useAuthStore';
import { buildCollectionShareUrl } from '@/utils/collectionMenu';
import { buildInviteUrl, inviteFriends } from '@/utils/inviteFriends';
import {
  buildShareAppUrl,
  INSTALL_CHECK_URLS,
  type ShareAppKey,
} from '@/utils/shareApps';
import { resolveUserLabels } from '@/utils/userDisplayName';

/** iOS can't present a second RN Modal until the first has finished dismissing. */
const MODAL_HANDOFF_DELAY_MS = 350;
const ICON_COLOR = '#FFFFFF';
const COPY_LINK_BG = '#3B82F6';
const SMS_BG = '#34C759';
const MORE_BG = '#4B93F5';

export type ShareToUsersTarget =
  | { kind: 'list'; listId: string }
  | { kind: 'profile'; userId: string }
  | { kind: 'business'; businessId: string }
  | { kind: 'pick'; itemId: string }
  | { kind: 'offer'; noteId: string }
  | { kind: 'collection'; collectionId: string }
  | { kind: 'invite' };

interface ShareToUsersSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  shareInfo?: ShareInfo | null;
  target: ShareToUsersTarget | null;
  onShared?: () => void;
}

function buildNativeShareUrl(
  target: ShareToUsersTarget | null,
  meId?: string | null,
): string | null {
  if (!target) return null;
  if (target.kind === 'invite') return buildInviteUrl(meId);
  const web = getWebAppUrl();
  if (!web) return null;

  switch (target.kind) {
    case 'list':
      return `${web}/list/${target.listId}?origin=share_link`;
    case 'profile':
      return `${web}/user/${target.userId}?origin=share_link`;
    case 'business':
      return `${web}/businesses/${target.businessId}?origin=share_link`;
    case 'collection':
      return buildCollectionShareUrl(web, target.collectionId);
    case 'offer':
      return `${web}/offers?id=${encodeURIComponent(target.noteId)}&origin=share_link`;
    case 'pick':
      return `${web}/explore?pick_id=${encodeURIComponent(target.itemId)}&origin=share_link`;
  }
}

async function shareWithUsers(
  target: ShareToUsersTarget,
  userIds: string[],
): Promise<void> {
  let response;
  switch (target.kind) {
    case 'list':
      response = await listService.shareList(target.listId, {
        user_ids: userIds,
        medium: 'in_app',
      });
      break;
    case 'profile':
      response = await accountService.shareProfile(target.userId, userIds);
      break;
    case 'business':
      response = await businessService.shareBusiness(target.businessId, userIds);
      break;
    case 'pick':
      response = await listService.shareListItem(target.itemId, userIds);
      break;
    case 'offer':
      response = await notesService.shareNote(target.noteId, userIds);
      break;
    case 'collection':
      response = await collectionService.shareCollectionWithUsers(
        target.collectionId,
        userIds,
      );
      break;
    case 'invite':
      // Invites go out via external apps only; there is no in-app recipient endpoint.
      throw new Error('Invite target cannot be shared with in-app users');
  }

  if (response.error) {
    throw new Error(response.error.message ?? 'Share failed');
  }
}

export function ShareToUsersSheet({
  visible,
  onClose,
  title,
  shareInfo,
  target,
  onShared,
}: ShareToUsersSheetProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { colorScheme } = useColorScheme();
  const searchIconColor = colorScheme === 'dark' ? '#F4F1EC' : '#1A1A1A';
  const insets = useSafeAreaInsets();
  const androidBottomInset = Platform.OS === 'android' ? insets.bottom - 24 : 0;
  const meId = useAuthStore((s) => s.user?.id);
  const { recipients } = useShareRecipients(visible);

  const [selectedUsers, setSelectedUsers] = useState<searchUserDAO[]>([]);
  const [isSharing, setIsSharing] = useState(false);
  const [sentIds, setSentIds] = useState<ReadonlySet<string>>(new Set());
  const [sendingIds, setSendingIds] = useState<ReadonlySet<string>>(new Set());
  // `searchOpen` hides the main sheet; `searchVisible` shows the search sheet after the handoff.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!visible) {
      setSentIds(new Set());
      setSendingIds(new Set());
    }
  }, [visible]);

  const isInvite = target?.kind === 'invite';
  const nativeShareUrl = useMemo(
    () => buildNativeShareUrl(target, meId),
    [target, meId],
  );

  const shareMessage = useMemo(() => {
    if (isInvite) {
      return nativeShareUrl
        ? t('home.following.findFriends.inviteMessage', { url: nativeShareUrl })
        : t('home.following.findFriends.inviteMessageNoUrl');
    }
    const shareTitle = shareInfo?.title?.trim() || '';
    if (nativeShareUrl) {
      return shareTitle
        ? t('share.nativeMessage', { title: shareTitle, url: nativeShareUrl })
        : t('share.nativeMessageUrlOnly', { url: nativeShareUrl });
    }
    return shareTitle
      ? t('share.nativeMessageTitleOnly', { title: shareTitle })
      : t('home.following.findFriends.inviteMessageNoUrl');
  }, [isInvite, nativeShareUrl, shareInfo?.title, t]);

  const handleClose = useCallback(() => {
    if (isSharing) return;
    setSelectedUsers([]);
    onClose();
  }, [isSharing, onClose]);

  const recordLinkShare = useCallback(() => {
    if (target?.kind === 'list') {
      void listService
        .shareList(target.listId, { medium: 'link' })
        .catch(() => undefined);
    }
  }, [target]);

  const handleAddUser = useCallback((user: searchUserDAO) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u.id === user.id) ? prev : [...prev, user],
    );
  }, []);

  const handleRemoveUser = useCallback((userId: string) => {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== userId));
  }, []);

  const handleNativeShare = useCallback(async () => {
    if (isSharing) return;
    try {
      const result = await Share.share({ message: shareMessage });
      if (result.action !== Share.sharedAction) return;

      recordLinkShare();
      setSelectedUsers([]);
      onShared?.();
      onClose();
    } catch {
      // User dismissed or share unavailable — match invite-friends quiet handling.
    }
  }, [isSharing, shareMessage, recordLinkShare, onShared, onClose]);

  const handleCopyLink = useCallback(async () => {
    try {
      await Clipboard.setStringAsync(nativeShareUrl ?? shareMessage);
      toast.success(t('share.linkCopied'));
    } catch {
      toast.error(t('share.error'));
    }
  }, [nativeShareUrl, shareMessage, t]);

  const handleAppPress = useCallback(
    async (app: ShareAppKey) => {
      const link = buildShareAppUrl(app, {
        message: shareMessage,
        url: nativeShareUrl,
        platform: Platform.OS,
      });
      if (!link) {
        await handleNativeShare();
        return;
      }

      // Custom-scheme apps: skip straight to the system share sheet when not installed.
      const probeUrl = INSTALL_CHECK_URLS[app];
      if (probeUrl) {
        const installed = await Linking.canOpenURL(probeUrl).catch(() => false);
        if (!installed) {
          await handleNativeShare();
          return;
        }
      }

      try {
        await Linking.openURL(link);
        recordLinkShare();
        onShared?.();
      } catch {
        // App not installed / scheme blocked — fall back to the system share sheet.
        await handleNativeShare();
      }
    },
    [shareMessage, nativeShareUrl, handleNativeShare, recordLinkShare, onShared],
  );

  const handleSendToUser = useCallback(
    async (user: searchUserDAO) => {
      if (!target) return;
      setSendingIds((prev) => new Set(prev).add(user.id));
      try {
        await shareWithUsers(target, [user.id]);
        void queryClient.invalidateQueries({ queryKey: ['shared-by-me'] });
        setSentIds((prev) => new Set(prev).add(user.id));
        toast.success(
          t('share.sentTo', { name: resolveUserLabels(user).primary }),
        );
        onShared?.();
      } catch (error) {
        console.error('Failed to share with user:', error);
        toast.error(t('share.error'));
      } finally {
        setSendingIds((prev) => {
          const next = new Set(prev);
          next.delete(user.id);
          return next;
        });
      }
    },
    [target, t, onShared, queryClient],
  );

  const handleSendSelected = useCallback(async () => {
    if (!target || selectedUsers.length === 0 || isSharing) return;
    setIsSharing(true);
    try {
      await shareWithUsers(
        target,
        selectedUsers.map((u) => u.id),
      );
      void queryClient.invalidateQueries({ queryKey: ['shared-by-me'] });
      toast.success(t('share.success'));
      setSelectedUsers([]);
      setSearchVisible(false);
      setSearchOpen(false);
      onShared?.();
      onClose();
    } catch (error) {
      console.error('Failed to share with users:', error);
      toast.error(t('share.error'));
    } finally {
      setIsSharing(false);
    }
  }, [target, selectedUsers, isSharing, t, onShared, onClose, queryClient]);

  const handleOpenSearch = useCallback(() => {
    setSearchOpen(true);
    handoffTimerRef.current = setTimeout(
      () => setSearchVisible(true),
      MODAL_HANDOFF_DELAY_MS,
    );
  }, []);

  const handleCloseSearch = useCallback(() => {
    if (isSharing) return;
    setSearchVisible(false);
    handoffTimerRef.current = setTimeout(
      () => setSearchOpen(false),
      MODAL_HANDOFF_DELAY_MS,
    );
  }, [isSharing]);

  const apps = useMemo<ShareAppItem[]>(
    () => [
      {
        key: 'copy',
        label: t('share.apps.copyLink'),
        backgroundColor: COPY_LINK_BG,
        icon: <Link2 size={26} color={ICON_COLOR} />,
        onPress: () => void handleCopyLink(),
      },
      {
        key: 'whatsapp',
        label: t('share.apps.whatsapp'),
        backgroundColor: SHARE_BRAND_COLORS.whatsapp,
        icon: <WhatsAppGlyph />,
        onPress: () => void handleAppPress('whatsapp'),
      },
      {
        key: 'messenger',
        label: t('share.apps.messenger'),
        backgroundColor: SHARE_BRAND_COLORS.messenger,
        icon: <MessengerGlyph />,
        onPress: () => void handleAppPress('messenger'),
      },
      {
        key: 'sms',
        label: t('share.apps.sms'),
        backgroundColor: SMS_BG,
        icon: <MessageCircle size={26} color={ICON_COLOR} fill={ICON_COLOR} />,
        onPress: () => void handleAppPress('sms'),
      },
      {
        key: 'facebook',
        label: t('share.apps.facebook'),
        backgroundColor: SHARE_BRAND_COLORS.facebook,
        icon: <FacebookGlyph />,
        onPress: () => void handleAppPress('facebook'),
      },
      {
        key: 'x',
        label: t('share.apps.x'),
        backgroundColor: SHARE_BRAND_COLORS.x,
        icon: <XGlyph />,
        onPress: () => void handleAppPress('x'),
      },
      {
        key: 'instagram',
        label: t('share.apps.instagram'),
        backgroundColor: SHARE_BRAND_COLORS.instagram,
        icon: <InstagramGlyph />,
        onPress: () => void handleAppPress('instagram'),
      },
      {
        key: 'more',
        label: t('share.apps.more'),
        backgroundColor: MORE_BG,
        icon: <Ellipsis size={26} color={ICON_COLOR} />,
        onPress: () => void handleNativeShare(),
      },
    ],
    [t, handleCopyLink, handleAppPress, handleNativeShare],
  );

  return (
    <>
      <Modal
        visible={visible && !searchOpen}
        onClose={handleClose}
        sheetClassName="pb-6"
      >
        <View className="gap-5">
          <View className="h-9 items-center justify-center">
            {isInvite ? null : (
              <Pressable
                onPress={handleOpenSearch}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('share.search')}
                className="absolute left-0 cursor-pointer"
              >
                <Search size={24} color={searchIconColor} />
              </Pressable>
            )}
            <Text className="font-geist-bold text-lg text-ink dark:text-dk-text">
              {title ?? t('share.sendTo')}
            </Text>
          </View>

          {isInvite ? null : (
            <>
              <ShareUserRow
                users={recipients}
                sentIds={sentIds}
                sendingIds={sendingIds}
                onSelectUser={(user) => void handleSendToUser(user)}
                onInvite={() => inviteFriends(t, meId)}
              />

              <View className="h-px bg-brand/15 dark:bg-dk-border" />
            </>
          )}

          <ShareAppsRow apps={apps} />

          {/* Edge-to-edge Android: keep content above the system navigation bar. */}
          {androidBottomInset > 0 ? (
            <View style={{ height: androidBottomInset }} />
          ) : null}
        </View>
      </Modal>

      <ShareSearchSheet
        visible={visible && searchVisible}
        onClose={handleCloseSearch}
        shareInfo={shareInfo}
        selectedUsers={selectedUsers}
        onAddUser={handleAddUser}
        onRemoveUser={handleRemoveUser}
        onSend={() => void handleSendSelected()}
        isSharing={isSharing}
        canSend={Boolean(target)}
      />
    </>
  );
}
