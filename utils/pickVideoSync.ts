import { VideoPrepareError, VideoTooLargeError, VideoTooLongError } from "@/utils/pickVideo";

export interface VideoSyncInput {
  /** The pick already has a ready video on the server. */
  hadExisting: boolean;
  /** The user removed the existing video in the form. */
  removed: boolean;
  /** A newly prepared clip is attached (replace, or first video). */
  hasNewVideo: boolean;
}

export interface VideoSyncPlan {
  deleteExisting: boolean;
  upload: boolean;
}

/**
 * What to do on save. One video per Pick: replacing deletes the old one first, because the
 * server rejects a second video while one is ready.
 */
export function planVideoSync({ hadExisting, removed, hasNewVideo }: VideoSyncInput): VideoSyncPlan {
  return {
    deleteExisting: hadExisting && (removed || hasNewVideo),
    upload: hasNewVideo,
  };
}

export type PickVideoErrorKey =
  | "profile.picks.videoTooLarge"
  | "profile.picks.videoTooLong"
  | "profile.picks.videoPrepareFailed";

/** Maps a prepare failure to the i18n key shown under the video field. */
export function pickVideoErrorKey(error: unknown): PickVideoErrorKey {
  if (error instanceof VideoTooLargeError) return "profile.picks.videoTooLarge";
  if (error instanceof VideoTooLongError) return "profile.picks.videoTooLong";
  if (error instanceof VideoPrepareError) return "profile.picks.videoPrepareFailed";
  return "profile.picks.videoPrepareFailed";
}

/** Compressor progress is 0..1 (some versions 0..100); always return an integer 0..100. */
export function toProgressPercent(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  const percent = progress <= 1 ? progress * 100 : progress;
  return Math.max(0, Math.min(100, Math.round(percent)));
}
