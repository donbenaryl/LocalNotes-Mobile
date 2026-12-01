import { usePendingShareLinkStore } from '@/stores/usePendingShareLinkStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { buildOpenSharedPath, parseShareUrl } from '@/utils/shareLinkRouting';

/**
 * Rewrites incoming system URLs (universal / app links such as
 * https://localnotesapp.com/list/<id>) into in-app routes. Anything that is not a share link
 * is passed through untouched.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  const target = parseShareUrl(path);
  console.log('[share-link] redirectSystemPath', { path, initial, target });
  if (!target) return path;

  const { isAuthenticated, isSessionLocked } = useAuthStore.getState();
  if (!isAuthenticated || isSessionLocked) {
    // Hold the link; the (app) layout opens it once the user is signed in / unlocked.
    usePendingShareLinkStore.getState().set(target, path);
    return '/';
  }
  return buildOpenSharedPath(target);
}
