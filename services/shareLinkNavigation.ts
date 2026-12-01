import { router, type Href } from 'expo-router';
import { useListDetailModalStore } from '@/stores/useListDetailModalStore';
import { useOfferDetailModalStore } from '@/stores/useOfferDetailModalStore';
import { usePendingShareLinkStore } from '@/stores/usePendingShareLinkStore';
import { useSharedPickStore } from '@/stores/useSharedPickStore';
import { withViewOrigin } from '@/utils/viewTracking';
import type { ShareLinkTarget } from '@/utils/shareLinkRouting';

/** Opens a parsed share target inside the app. Call only while authenticated. */
export function openShareTarget(target: ShareLinkTarget): void {
  console.log('[share-link] openShareTarget', target);
  const id = encodeURIComponent(target.id);
  switch (target.kind) {
    case 'profile':
      router.replace(withViewOrigin(`/(app)/(stack)/profile/${id}`, 'share_link') as Href);
      return;
    case 'business':
      router.replace(withViewOrigin(`/(app)/(stack)/business/${id}`, 'share_link') as Href);
      return;
    case 'smart-pick':
      router.replace(`/(app)/(stack)/smart-pick/${id}` as Href);
      return;
    case 'list':
      router.replace('/(app)/(tabs)/home' as Href);
      useListDetailModalStore.getState().open(target.id, 'share_link');
      return;
    case 'offer':
      router.replace('/(app)/(tabs)/home/offers' as Href);
      useOfferDetailModalStore.getState().open(target.id, 'share_link');
      return;
    case 'pick':
      router.replace('/(app)/(tabs)/home' as Href);
      useSharedPickStore.getState().open(target.id);
      return;
  }
}

/** Opens a link that was held while the user was signed out, if there is one. */
export function consumePendingShareLink(): void {
  const target = usePendingShareLinkStore.getState().take();
  console.log('[share-link] consumePending', target);
  if (target) openShareTarget(target);
}
