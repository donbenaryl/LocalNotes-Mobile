import { useEffect } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { PageLoader } from '@/components/ui/PageLoader';
import { openShareTarget } from '@/services/shareLinkNavigation';
import { parseShareTargetParams } from '@/utils/shareLinkRouting';

/** Landing route for share links rewritten by app/+native-intent.tsx. */
export default function OpenSharedRoute() {
  const router = useRouter();
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();

  useEffect(() => {
    const target = parseShareTargetParams(kind, id);
    if (target) openShareTarget(target);
    else router.replace('/(app)/(tabs)/home' as Href);
  }, [kind, id, router]);

  return <PageLoader />;
}
