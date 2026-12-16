import { File } from "expo-file-system";
import { Video, getVideoMetaData } from "react-native-compressor";
import { getThumbnailAsync } from "expo-video-thumbnails";
import type { RNFile } from "@/http/types";
import {
  MAX_PICK_VIDEO_BYTES,
  MAX_PICK_VIDEO_SECONDS,
  PICK_THUMBNAIL_CONTENT_TYPE,
  PICK_THUMBNAIL_QUALITY,
  PICK_THUMBNAIL_TIME_MS,
  PICK_VIDEO_BITRATE,
  PICK_VIDEO_CONTENT_TYPE,
  PICK_VIDEO_DURATION_TOLERANCE_SECONDS,
  PICK_VIDEO_MAX_SIZE_PX,
} from "@/constants/pickVideo";

export class VideoTooLargeError extends Error {
  readonly size: number;
  constructor(size: number) {
    super(`Compressed video is ${size} bytes, over the ${MAX_PICK_VIDEO_BYTES} byte limit`);
    this.name = "VideoTooLargeError";
    this.size = size;
  }
}

export class VideoTooLongError extends Error {
  readonly duration: number;
  constructor(duration: number) {
    super(`Video is ${duration}s, over the ${MAX_PICK_VIDEO_SECONDS}s limit`);
    this.name = "VideoTooLongError";
    this.duration = duration;
  }
}

/** Compression or thumbnail generation failed (not a limit problem). */
export class VideoPrepareError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "VideoPrepareError";
  }
}

export interface PreparedPickVideo {
  videoFile: RNFile;
  thumbFile: RNFile;
  /** Compressed video size in bytes, always <= MAX_PICK_VIDEO_BYTES. */
  size: number;
  /** Seconds, clamped into (0, MAX_PICK_VIDEO_SECONDS]. */
  duration: number;
}

export function isWithinSizeLimit(size: number): boolean {
  return Number.isFinite(size) && size > 0 && size <= MAX_PICK_VIDEO_BYTES;
}

export function isWithinDurationLimit(duration: number): boolean {
  return (
    Number.isFinite(duration) &&
    duration > 0 &&
    duration <= MAX_PICK_VIDEO_SECONDS + PICK_VIDEO_DURATION_TOLERANCE_SECONDS
  );
}

function clampDuration(duration: number): number {
  return Math.min(duration, MAX_PICK_VIDEO_SECONDS);
}

/** How close a metadata reading must be to `pickerSeconds * 1000` to count as milliseconds. */
const DURATION_MS_RELATIVE_TOLERANCE = 0.15;

function pickerDurationToSeconds(pickerDurationMs?: number | null): number | null {
  if (pickerDurationMs == null || !Number.isFinite(pickerDurationMs) || pickerDurationMs <= 0) {
    return null;
  }
  return pickerDurationMs / 1000;
}

function matchesPickerMilliseconds(metadataSeconds: number, pickerSeconds: number): boolean {
  const expectedMs = pickerSeconds * 1000;
  if (!Number.isFinite(metadataSeconds) || metadataSeconds <= 0 || expectedMs <= 0) return false;
  return Math.abs(metadataSeconds - expectedMs) / expectedMs <= DURATION_MS_RELATIVE_TOLERANCE;
}

/**
 * Duration to trust before compression. Picker duration is milliseconds.
 * A trimmed export's container duration is often 0, non-finite, that length in milliseconds
 * (timescale 1), or the pre-trim length. When the picker length is inside the cap, use it so a
 * bad header does not reject a short clip. Callers still reject the compressed file on its own
 * duration: this fallback does not apply after compression.
 */
export function resolveSourceDurationSeconds(
  metadataSeconds: number,
  pickerDurationMs?: number | null,
): number {
  const pickerSeconds = pickerDurationToSeconds(pickerDurationMs);
  if (pickerSeconds != null && matchesPickerMilliseconds(metadataSeconds, pickerSeconds)) {
    return pickerSeconds;
  }
  if (isWithinDurationLimit(metadataSeconds)) return metadataSeconds;
  if (pickerSeconds != null && isWithinDurationLimit(pickerSeconds)) return pickerSeconds;
  return metadataSeconds;
}

function resolveCompressedDurationSeconds(
  metadataSeconds: number,
  pickerDurationMs?: number | null,
): number {
  const pickerSeconds = pickerDurationToSeconds(pickerDurationMs);
  if (pickerSeconds != null && matchesPickerMilliseconds(metadataSeconds, pickerSeconds)) {
    return pickerSeconds;
  }
  return metadataSeconds;
}

/**
 * Compresses a picked clip to 720p H.264 (~2.4 Mbps), builds a JPEG thumbnail and enforces the
 * 5 MB cap. The raw camera file is never returned: if the compressed output is over the cap this
 * throws `VideoTooLargeError` and nothing is uploaded.
 *
 * Trimming: react-native-compressor has no trim API, so clips longer than 10s are rejected with
 * `VideoTooLongError`. iOS trims in the picker (`videoExportPreset` must not be passthrough).
 * `pickerDurationMs` is `ImagePickerAsset.duration` (milliseconds). It is used when the source
 * file header does not match the trim. The compressed file is still rejected when it is over 10s.
 */
export async function preparePickVideo(
  sourceUri: string,
  onProgress?: (progress: number) => void,
  pickerDurationMs?: number | null,
): Promise<PreparedPickVideo> {
  let metadataDuration: number;
  try {
    metadataDuration = (await getVideoMetaData(sourceUri)).duration;
  } catch (cause) {
    throw new VideoPrepareError("Could not read the video", { cause });
  }
  const sourceDuration = resolveSourceDurationSeconds(metadataDuration, pickerDurationMs);
  if (!isWithinDurationLimit(sourceDuration)) {
    throw new VideoTooLongError(sourceDuration);
  }

  let compressedUri: string;
  try {
    compressedUri = await Video.compress(
      sourceUri,
      {
        compressionMethod: "manual",
        bitrate: PICK_VIDEO_BITRATE,
        maxSize: PICK_VIDEO_MAX_SIZE_PX,
        // Drops GPS and creation date from the stored clip.
        preserveMetadata: false,
      },
      onProgress,
    );
  } catch (cause) {
    throw new VideoPrepareError("Video compression failed", { cause });
  }

  let size: number;
  try {
    size = new File(compressedUri).size;
  } catch (cause) {
    throw new VideoPrepareError("Could not read the compressed video", { cause });
  }
  // Same bytes the server will see: reject before any network call.
  if (!isWithinSizeLimit(size)) {
    throw new VideoTooLargeError(size);
  }

  let duration = sourceDuration;
  try {
    const compressedRaw = (await getVideoMetaData(compressedUri)).duration;
    const compressedDuration = resolveCompressedDurationSeconds(compressedRaw, pickerDurationMs);
    if (Number.isFinite(compressedDuration) && compressedDuration > 0) {
      if (!isWithinDurationLimit(compressedDuration)) {
        throw new VideoTooLongError(compressedDuration);
      }
      duration = compressedDuration;
    }
  } catch (error) {
    if (error instanceof VideoTooLongError) throw error;
    // Keep the source duration; the server only needs a value in (0, 10].
  }

  let thumbUri: string;
  try {
    ({ uri: thumbUri } = await getThumbnailAsync(compressedUri, {
      time: PICK_THUMBNAIL_TIME_MS,
      quality: PICK_THUMBNAIL_QUALITY,
    }));
  } catch (cause) {
    throw new VideoPrepareError("Thumbnail generation failed", { cause });
  }

  return {
    videoFile: { uri: compressedUri, name: "video.mp4", type: PICK_VIDEO_CONTENT_TYPE },
    thumbFile: { uri: thumbUri, name: "thumb.jpg", type: PICK_THUMBNAIL_CONTENT_TYPE },
    size,
    duration: clampDuration(duration),
  };
}
