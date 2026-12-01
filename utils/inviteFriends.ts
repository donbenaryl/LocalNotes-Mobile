import { Share } from 'react-native';
import type { TFunction } from 'i18next';
import { getWebAppUrl } from '@/http/environment.config';

/** Sign-up link tagged with the inviter so the backend can record `referred_by`. */
export function buildInviteUrl(userId?: string | null): string | null {
  const webUrl = getWebAppUrl();
  if (!webUrl) return null;
  return userId ? `${webUrl}/sign-up?ref=${encodeURIComponent(userId)}` : webUrl;
}

export function inviteFriends(t: TFunction, userId?: string | null): void {
  const url = buildInviteUrl(userId);
  void Share.share({
    message: url
      ? t('home.following.findFriends.inviteMessage', { url })
      : t('home.following.findFriends.inviteMessageNoUrl'),
  }).catch(() => undefined);
}
