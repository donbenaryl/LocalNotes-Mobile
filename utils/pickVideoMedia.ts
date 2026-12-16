import type { ListItemImage, PickVideo } from "@/http/list-api/types";
import { resolveImageUrl } from "@/utils/httpHelpers";

interface PickMedia {
  images?: ListItemImage[] | null;
  video?: PickVideo | null;
}

/** Thumbnail URL of the pick's video, or null (no video, or a payload without a thumbnail). */
export function pickVideoThumbnailUrl(pick: Pick<PickMedia, "video">): string | null {
  const url = pick.video?.thumbnail_url;
  if (!url) return null;
  return resolveImageUrl(url) ?? url;
}

/** Playable URL, only used after the user taps play. */
export function pickVideoPlayUrl(pick: Pick<PickMedia, "video">): string | null {
  const url = pick.video?.video_url;
  if (!url) return null;
  return resolveImageUrl(url) ?? url;
}

/**
 * Clip to review in the editor. A file just prepared on the device wins and is returned
 * unchanged (`file://` must not be resolved against the API origin). Otherwise the saved video.
 */
export function pickVideoReviewUri(
  localUri: string | null | undefined,
  saved: PickVideo | null | undefined,
): string | null {
  if (localUri) return localUri;
  return pickVideoPlayUrl({ video: saved });
}

/**
 * Still image for feed cards: the first photo when there is one (as before), otherwise the video
 * thumbnail. Never a video URL, so no video bytes load in feeds.
 */
export function pickCoverImageUrl(pick: PickMedia): string | null {
  const first = pick.images?.[0]?.url;
  if (first) return resolveImageUrl(first) ?? first;
  return pickVideoThumbnailUrl(pick);
}

/**
 * Small preview image for pick rows: first photo, then the video thumbnail, then the business
 * logo. Never a video URL.
 */
export function pickPreviewImageUrl(
  pick: PickMedia & { business?: { logo?: string | null } | null },
): string | null {
  return pickCoverImageUrl(pick) ?? resolveImageUrl(pick.business?.logo);
}

/** True when the cover shown is the video thumbnail, so the card shows a play badge. */
export function pickCoverIsVideo(pick: PickMedia): boolean {
  return !pick.images?.[0]?.url && pickVideoThumbnailUrl(pick) !== null;
}

/** Picks with a visible cover (photo or video thumbnail) first; otherwise keeps order. Does not mutate. */
export function sortPicksByCover<T extends PickMedia>(picks: T[]): T[] {
  return [...picks].sort((a, b) => {
    const aHas = pickCoverImageUrl(a) !== null;
    const bHas = pickCoverImageUrl(b) !== null;
    if (aHas === bHas) return 0;
    return aHas ? -1 : 1;
  });
}

export interface PickGalleryItem {
  type: "image" | "video";
  uri: string;
}

/**
 * Fullscreen gallery for a pick. The video is first, and only when both a thumbnail and a play
 * URL exist (same rule as the detail carousel). Photos follow in order. The video item uses the
 * play URL, never the thumbnail.
 */
export function pickDetailGallery(pick: PickMedia): PickGalleryItem[] {
  const items: PickGalleryItem[] = [];
  const thumbnail = pickVideoThumbnailUrl(pick);
  const playUrl = pickVideoPlayUrl(pick);
  if (thumbnail && playUrl) {
    items.push({ type: "video", uri: playUrl });
  }

  for (const image of pick.images ?? []) {
    const uri = resolveImageUrl(image.url) ?? image.url;
    if (uri) items.push({ type: "image", uri });
  }

  return items;
}

/** -1 goes to the previous page, 1 to the next, 0 stays. Finger travel is `translationX`. */
export function gallerySwipeDirection(
  translationX: number,
  threshold = 48,
): -1 | 0 | 1 {
  if (translationX <= -threshold) return 1;
  if (translationX >= threshold) return -1;
  return 0;
}
