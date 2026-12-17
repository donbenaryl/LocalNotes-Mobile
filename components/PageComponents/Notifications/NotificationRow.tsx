import { Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Bookmark,
  Heart,
  Sparkles,
  UserPlus,
  Eye,
  Bell,
  Building2,
  BellRing,
  Send,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Avatar } from '@/components/ui/Avatar';
import type { notificationItemDAO } from '@/http/account-api/types';
import { formatRelativeTime } from '@/utils/time';
import { resolveUserLabels } from '@/utils/userDisplayName';

interface NotificationRowProps {
  item: notificationItemDAO;
  onPress: (item: notificationItemDAO) => void;
}

interface BadgeConfig {
  icon: LucideIcon;
  bgClass: string;
  label?: string;
}

function getBadgeConfig(type: string): BadgeConfig {
  switch (type) {
    case 'LIST_WAS_SAVED':
    case 'BUSINESS_WAS_SAVED':
      return { icon: Bookmark, bgClass: 'bg-emerald-700' };
    case 'LIST_WAS_LIKED':
      return { icon: Heart, bgClass: 'bg-rose-600' };
    case 'NEW_FOLLOWER':
      return { icon: UserPlus, bgClass: 'bg-violet-600' };
    case 'SPOTLIGHT_FEATURED':
      return { icon: Sparkles, bgClass: 'bg-brand' };
    case 'BUSINESS_VIEWED':
      return { icon: Eye, bgClass: 'bg-brand' };
    case 'BUSINESS_SMART_ALERT':
      return { icon: BellRing, bgClass: 'bg-brand' };
    case 'BUSINESS_CLAIM_APPROVED':
      return { icon: Building2, bgClass: 'bg-emerald-700' };
    case 'BUSINESS_CLAIM_REJECTED':
      return { icon: Building2, bgClass: 'bg-rose-600' };
    case 'LIST_SHARED_WITH_YOU':
    case 'PROFILE_SHARED_WITH_YOU':
    case 'PICK_SHARED_WITH_YOU':
    case 'OFFER_SHARED_WITH_YOU':
    case 'PLACE_SHARED_WITH_YOU':
    case 'COLLECTION_SHARED_WITH_YOU':
      return { icon: Send, bgClass: 'bg-violet-600' };
    default:
      return { icon: Bell, bgClass: 'bg-gray-600' };
  }
}

export function NotificationRow({ item, onPress }: NotificationRowProps) {
  const { t } = useTranslation();
  const accountName = item.related_account
    ? resolveUserLabels(item.related_account).primary
    : t('notifications.actions.someone');
  const listName =
    item.related_list?.name ?? t('notifications.actions.aList');
  const badge = getBadgeConfig(item.notification_type);
  const BadgeIcon = badge.icon;
  const unread = !item.is_read;

  const actionPhrase = (() => {
    switch (item.notification_type) {
      case 'LIST_WAS_SAVED':
        return t('notifications.actions.savedYourList');
      case 'BUSINESS_WAS_SAVED':
        return t('notifications.actions.savedYourBusiness');
      case 'LIST_WAS_LIKED':
        return t('notifications.actions.likedYourList');
      case 'NEW_FOLLOWER':
        return t('notifications.actions.startedFollowing');
      case 'SPOTLIGHT_FEATURED':
        return t('notifications.actions.spotlightFeatured');
      case 'BUSINESS_VIEWED':
        return t('notifications.actions.businessViewed');
      case 'LIST_SHARED_WITH_YOU':
        return t('notifications.actions.sharedList');
      case 'PROFILE_SHARED_WITH_YOU':
        return t('notifications.actions.sharedProfile');
      case 'PICK_SHARED_WITH_YOU':
        return t('notifications.actions.sharedPick');
      case 'OFFER_SHARED_WITH_YOU':
        return t('notifications.actions.sharedOffer');
      case 'PLACE_SHARED_WITH_YOU':
        return t('notifications.actions.sharedPlace');
      case 'COLLECTION_SHARED_WITH_YOU':
        return t('notifications.actions.sharedCollection');
      default:
        return t('notifications.actions.fallback');
    }
  })();

  const showListTitle =
    !!item.related_list?.name &&
    (item.notification_type === 'LIST_WAS_SAVED' ||
      item.notification_type === 'LIST_WAS_LIKED' ||
      item.notification_type === 'SPOTLIGHT_FEATURED' ||
      item.notification_type === 'LIST_SHARED_WITH_YOU');

  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      activeOpacity={0.7}
      className={`flex-row items-start gap-3 border-b border-gray-100 px-4 py-3 dark:border-dk-line cursor-pointer ${
        unread ? 'bg-brand-tint/40 dark:bg-dk-card/40' : ''
      }`}
    >
      <View className="relative mt-0.5 w-2 shrink-0 items-center">
        {unread ? <View className="mt-3 h-1.5 w-1.5 rounded-full bg-brand dark:bg-gray-100" /> : null}
      </View>

      <View className="relative shrink-0">
        <Avatar
          name={accountName}
          src={item.related_account?.profile_image ?? undefined}
          size="md"
        />
      </View>

      <View className="min-w-0 flex-1">
        {item.text ? (
          <Text className="font-geist text-[13px] leading-5 text-ink dark:text-dk-text">
            {item.text}
          </Text>
        ) : (
          <Text className="font-geist text-[13px] leading-5 text-ink dark:text-dk-text">
            <Text className="font-geist-bold">{accountName}</Text>
            {item.notification_type === 'SPOTLIGHT_FEATURED' ? (
              <>
                {', '}
                {actionPhrase}
              </>
            ) : (
              <>
                {' '}
                {actionPhrase}
              </>
            )}
            {showListTitle ? (
              <>
                {' '}
                <Text className="font-geist-bold">{`"${listName}"`}</Text>
              </>
            ) : null}
          </Text>
        )}
        <Text className="mt-1 font-geist text-[11px] text-gray-500 dark:text-dk-muted">
          {formatRelativeTime(item.created_at)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
