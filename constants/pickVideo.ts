/**
 * Single source of truth for Pick video limits on the phone. Mirrors the backend
 * `lists/video_limits.py`: the server enforces the same caps (presigned POST policy + confirm).
 */
export const MAX_PICK_VIDEO_BYTES = 5 * 1024 * 1024; // 5,242,880: hard cap, never raise
export const MAX_PICK_VIDEO_SECONDS = 10;
/** Containers often report a hair over the nominal length (10.02s); tolerate it, then clamp. */
export const PICK_VIDEO_DURATION_TOLERANCE_SECONDS = 0.5;
export const PICK_VIDEO_CONTENT_TYPE = "video/mp4";
export const PICK_THUMBNAIL_CONTENT_TYPE = "image/jpeg";
/** Longest side in px; 1280 gives 720p for both landscape and portrait clips. */
export const PICK_VIDEO_MAX_SIZE_PX = 1280;
export const PICK_VIDEO_BITRATE = 2_400_000; // about 2.4 Mbps, roughly 3 MB for 10s
export const PICK_THUMBNAIL_QUALITY = 0.7;
export const PICK_THUMBNAIL_TIME_MS = 500;
