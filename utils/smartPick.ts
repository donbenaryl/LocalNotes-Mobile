import { Linking, Platform } from 'react-native';
import { STRETCH_ENGINE_VALUE, type SmartPickEngineValue } from '@/constants/smartPick';
import type { ConversationResult, DetailedConversation } from '@/http/smart-pick-api/types';
import type { ListItemPublic } from '@/http/list-api/types';

/** Ported from the web app's AIRecommendationResult.tsx match-percent tiers. */
export function getMatchLabel(percent: number | null | undefined): string {
  if (percent == null) return 'Possible match';
  if (percent >= 90) return 'Strong match';
  if (percent >= 75) return 'Good match';
  if (percent >= 60) return 'Decent match';
  return 'Possible match';
}

/** Prefer the stored percentage; fall back to the breakdown's final score. */
export function resolveMatchPercent(result: ConversationResult): number | null {
  return result.match_percentage ?? result.match_summary?.final_percentage ?? null;
}

/** Only "Something different" gets the connector-purple, lower-score, "stretch" treatment. */
export function isStretchEngine(personality: string | null | undefined): boolean {
  return personality === STRETCH_ENGINE_VALUE;
}

/** Opens the device's native maps app centered on a pick's coordinates. */
export function openInMaps(latitude: number, longitude: number, label: string): void {
  const query = encodeURIComponent(label);
  const url = Platform.select({
    ios: `maps:0,0?q=${query}@${latitude},${longitude}`,
    android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${query})`,
    default: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
  });

  void Linking.openURL(url as string);
}

/**
 * A saved conversation only carries its `messages` transcript (engine choice
 * isn't stored as its own field), so we detect the "stretch" engine the same
 * way the summary chips are built — by checking the message text.
 */
export function isStretchConversation(conversation: DetailedConversation): boolean {
  return conversation.messages.some((message) =>
    message.message.toLowerCase().includes('something different'),
  );
}

/**
 * The same business can come back multiple times under different rankings
 * (ported from the web app's dedupeResultsByBestRank) — keep only each
 * business's best (lowest) ranking entry, in ranking order.
 */
export function dedupeSmartPickResults(results: ConversationResult[]): ConversationResult[] {
  const bestByKey = new Map<string, ConversationResult>();

  for (const result of results) {
    const key =
      result.pick?.business?.id ??
      result.pick?.unverified_business?.id ??
      result.pick?.unverified_business?.name ??
      result.id;

    const existing = bestByKey.get(key);
    if (!existing || result.ranking < existing.ranking) {
      bestByKey.set(key, result);
    }
  }

  return Array.from(bestByKey.values()).sort((a, b) => a.ranking - b.ranking);
}

/**
 * Adapts a Smart Pick result's slim `pick` into the `ListItemPublic` shape that
 * PickDetailModal expects. Returns null when the result has no pick.
 */
export function mapSmartPickResultToListItemPublic(
  result: ConversationResult,
): ListItemPublic | null {
  const pick = result.pick;
  if (!pick) return null;

  const businessType = pick.business?.business_type;

  return {
    id: pick.id,
    business_name: pick.business?.name ?? pick.unverified_business?.name ?? null,
    business_id: pick.business?.id ?? null,
    is_verified: false,
    is_favorite: false,
    is_liked: false,
    likes: 0,
    is_owner: false,
    owner: {
      id: pick.user?.id ?? '',
      name: pick.user?.name ?? '',
      username: pick.user?.username ?? null,
      profile_image: pick.user?.profile_image_url ?? null,
      personality_color: (pick.user?.personality_color as Record<string, number> | null) ?? null,
      personality_name: pick.user?.personality_name ?? null,
    },
    description: pick.description ?? result.description ?? '',
    tags: pick.tags,
    categories: businessType ? [businessType] : [],
    images: pick.images,
    list_usage_count: 0,
    location: pick.location,
  };
}

export type { SmartPickEngineValue };
