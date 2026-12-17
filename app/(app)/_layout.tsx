import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { OfferDetailsMain } from '@/components/PageComponents/Offers/OfferDetailsMain';
import { ListDetailModal } from '@/components/ui/ListDetailModal';
import { CreateCollectionHost } from '@/components/PageComponents/Collections/CreateCollectionHost';
import { SaveToCollectionHost } from '@/components/PageComponents/Collections/SaveToCollectionHost';
import { AppOverlayHost } from '@/components/ui/AppOverlayHost';
import { SharedPickModal } from '@/components/ui/SharedPickModal';
import { consumePendingShareLink } from '@/services/shareLinkNavigation';
import { PageLoader } from '@/components/ui/PageLoader';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useLocationLaunchPrompt } from '@/hooks/useLocationLaunchPrompt';
import { usePendingShareLinkStore } from '../../stores/usePendingShareLinkStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useListDetailModalStore } from '../../stores/useListDetailModalStore';
import { useOfferDetailModalStore } from '../../stores/useOfferDetailModalStore';
import { hydrateUserProfile } from '../../services/authBootstrap';

export default function AppLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isSessionLocked = useAuthStore((s) => s.isSessionLocked);
  const user = useAuthStore((s) => s.user);
  const [isHydrating, setIsHydrating] = useState(isAuthenticated && !user);
  const listModalId = useListDetailModalStore((s) => s.listId);
  const listModalViewOrigin = useListDetailModalStore((s) => s.viewOrigin);
  const listModalInitial = useListDetailModalStore((s) => s.initialList);
  const closeListModal = useListDetailModalStore((s) => s.close);
  const offerModalId = useOfferDetailModalStore((s) => s.noteId);
  const offerModalViewOrigin = useOfferDetailModalStore((s) => s.viewOrigin);
  const closeOfferModal = useOfferDetailModalStore((s) => s.close);
  usePushNotifications();
  useLocationLaunchPrompt(isAuthenticated && !isSessionLocked && Boolean(user));

  useEffect(() => {
    if (!isAuthenticated || isSessionLocked || user) {
      setIsHydrating(false);
      return;
    }

    let cancelled = false;

    async function hydrate() {
      const hydrated = await hydrateUserProfile();
      if (!hydrated) {
        await useAuthStore.getState().clearAuth();
      }
      if (!cancelled) {
        setIsHydrating(false);
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isSessionLocked, user]);

  const isReady = isAuthenticated && !isSessionLocked && !isHydrating;
  const pendingShareLink = usePendingShareLinkStore((s) => s.pending);
  useEffect(() => {
    if (isReady && pendingShareLink) consumePendingShareLink();
  }, [isReady, pendingShareLink]);

  if (isSessionLocked) {
    return <Redirect href="/sign-in" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/welcome" />;
  }

  if (isHydrating) {
    return <PageLoader />;
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <ListDetailModal
        visible={Boolean(listModalId)}
        listId={listModalId}
        onClose={closeListModal}
        viewOrigin={listModalViewOrigin ?? undefined}
        initialList={listModalInitial}
      />
      <AppOverlayHost />
      <SaveToCollectionHost />
      <CreateCollectionHost />
      <SharedPickModal />
      <OfferDetailsMain
        visible={Boolean(offerModalId)}
        noteId={offerModalId ?? undefined}
        onClose={closeOfferModal}
        viewOrigin={offerModalViewOrigin ?? undefined}
      />
    </>
  );
}
