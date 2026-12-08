import { useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { useAuthStore } from '../stores/useAuthStore';
import { getPostAuthRoute } from '../utils/personality';
import { getPersonalitySkipCount } from '../utils/personalitySkips';

/**
 * For auth entry screens (welcome, sign-in). When the screen regains focus
 * (e.g. an edge-swipe back from Home) and the user is already signed in,
 * send them back to the signed-in area.
 *
 * Deliberately focus-based, not reactive: sign-in / sign-up call `setAuth`
 * mid-flow and then navigate on their own (personality quiz etc.).
 * A biometric-locked session is left alone because `sign-in` is its lock screen.
 */
export function useRedirectIfAuthenticated() {
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      async function redirect() {
        const { isAuthenticated, isSessionLocked, user } =
          useAuthStore.getState();
        if (!isAuthenticated || isSessionLocked) return;

        const route = getPostAuthRoute(user?.personalityName, {
          source: user?.personalitySource,
          skipCount: await getPersonalitySkipCount(),
        });

        if (cancelled) return;
        const state = useAuthStore.getState();
        if (!state.isAuthenticated || state.isSessionLocked) return;
        router.replace(route as Href);
      }

      void redirect();
      return () => {
        cancelled = true;
      };
    }, [router]),
  );
}
