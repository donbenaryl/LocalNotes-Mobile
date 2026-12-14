import en from '../locales/en';

/** Keys consumed by the follow / unfollow, profile-actions, invite and find-friends UI. */
function get(path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((acc, k) => (acc as Record<string, unknown> | undefined)?.[k], en);
}

const STRING_KEYS: Record<string, string[]> = {
  'profile.info.unfollowA11y': ['{{name}}'],
  'profile.info.unfollowTitle': ['{{name}}'],
  'profile.info.unfollowBody': [],
  'profile.info.unfollowConfirm': [],
  'profile.safety.report': [],
  'profile.safety.block': ['{{name}}'],
  'common.cancel': [],
  'alerts.comingSoon': [],
  'alerts.comingSoonMessage': [],
  'home.following.findFriends.rowLabel': [],
  'home.following.findFriends.modalTitle': [],
  'home.following.findFriends.inviteMessage': ['{{url}}'],
  'home.following.findFriends.inviteMessageNoUrl': [],
  'home.following.findFriends.connectNow.title': [],
  'home.following.findFriends.connectNow.subtitle': [],
  'home.following.findFriends.inviteFriends.title': [],
  'home.following.findFriends.inviteFriends.subtitle': [],
  'home.following.findFriends.findContacts.title': [],
  'home.following.findFriends.findContacts.subtitle': [],
  'home.following.findFriends.findContactsModal.title': [],
  'home.following.findFriends.findContactsModal.subtitle': [],
  'home.following.findFriends.findContactsModal.empty': [],
  'home.following.findFriends.findContactsModal.loadError': [],
  'home.following.findFriends.findContactsModal.permissionDenied': [],
  'home.following.findFriends.findContactsModal.allowAccess': [],
  'home.following.findFriends.findContactsModal.openSettings': [],
  'home.following.findFriends.findContactsModal.inYourContacts': ['{{name}}'],
  'home.following.findFriends.findContactsModal.verifyPromptTitle': [],
  'home.following.findFriends.findContactsModal.verifyPromptBody': [],
  'home.following.findFriends.findContactsModal.verifyPromptCta': [],
};

describe('en locale keys for follow / find-friends changes', () => {
  it.each(Object.entries(STRING_KEYS))('%s exists with its placeholders', (key, placeholders) => {
    const value = get(key);
    expect(typeof value).toBe('string');
    expect((value as string).length).toBeGreaterThan(0);
    for (const p of placeholders) expect(value).toContain(p);
  });

  it('every find-friends option id used by FollowingFindFriends has title + subtitle', () => {
    for (const id of ['connectNow', 'inviteFriends', 'findContacts']) {
      expect(typeof get(`home.following.findFriends.${id}.title`)).toBe('string');
      expect(typeof get(`home.following.findFriends.${id}.subtitle`)).toBe('string');
    }
  });
});
