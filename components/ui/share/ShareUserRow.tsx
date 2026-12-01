import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check, UserPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/ui/Avatar';
import type { searchUserDAO } from '@/http/account-api/types';
import { resolveUserLabels } from '@/utils/userDisplayName';

interface ShareUserRowProps {
  users: searchUserDAO[];
  sentIds: ReadonlySet<string>;
  sendingIds: ReadonlySet<string>;
  onSelectUser: (user: searchUserDAO) => void;
  onInvite: () => void;
}

const SHEET_GUTTER = 32;
const INVITE_PURPLE = '#8B3FE6';
const SENT_GREEN = '#22C55E';

export function ShareUserRow({
  users,
  sentIds,
  sendingIds,
  onSelectUser,
  onInvite,
}: ShareUserRowProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-8"
      contentContainerStyle={{ paddingHorizontal: SHEET_GUTTER, gap: 8 }}
    >
      {users.map((user) => {
        const sent = sentIds.has(user.id);
        const sending = sendingIds.has(user.id);
        return (
          <Pressable
            key={user.id}
            onPress={() => onSelectUser(user)}
            disabled={sent || sending}
            accessibilityRole="button"
            accessibilityLabel={resolveUserLabels(user).primary}
            className="w-[72px] cursor-pointer items-center gap-1.5"
          >
            <View style={{ opacity: sending ? 0.5 : 1 }}>
              <Avatar
                name={resolveUserLabels(user).primary}
                src={user.profile_image_url ?? undefined}
                size="md2"
              />
              {sent ? (
                <View
                  className="absolute bottom-0 right-0 h-5 w-5 items-center justify-center rounded-full border-2 border-card dark:border-dk-card"
                  style={{ backgroundColor: SENT_GREEN }}
                >
                  <Check size={11} color="#FFFFFF" strokeWidth={3} />
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={2}
              className="text-center font-geist text-xs text-ink dark:text-dk-text"
            >
              {sent ? t('share.sent') : resolveUserLabels(user).primary}
            </Text>
          </Pressable>
        );
      })}

      <Pressable
        onPress={onInvite}
        accessibilityRole="button"
        accessibilityLabel={t('home.following.findFriends.inviteFriends.title')}
        className="w-[72px] cursor-pointer items-center gap-1.5"
      >
        <View
          className="h-14 w-14 items-center justify-center rounded-full"
          style={{ backgroundColor: INVITE_PURPLE }}
        >
          <UserPlus size={26} color="#FFFFFF" />
        </View>
        <Text
          numberOfLines={2}
          className="text-center font-geist text-xs text-ink dark:text-dk-text"
        >
          {t('home.following.findFriends.inviteFriends.title')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
