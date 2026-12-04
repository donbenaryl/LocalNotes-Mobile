import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { RNFile } from "@/http/types";

export const UPLOAD_IMAGE_MAX_DIMENSION = 1600;
export const UPLOAD_IMAGE_JPEG_QUALITY = 0.7;

interface PickedAsset {
  uri: string;
  width?: number;
  height?: number;
  fileName?: string | null;
  mimeType?: string | null;
}

/** Resize target keeping aspect ratio; null when the image is already small enough. */
export function computeResizeTarget(
  width: number | undefined,
  height: number | undefined,
  max: number = UPLOAD_IMAGE_MAX_DIMENSION,
): { width: number } | { height: number } | null {
  if (!width || !height) return null;
  if (Math.max(width, height) <= max) return null;
  return width >= height ? { width: max } : { height: max };
}

function toJpegName(name: string | null | undefined, index: number): string {
  const base = (name ?? `image-${index}`).replace(/\.[^./\\]+$/, "");
  return `${base || `image-${index}`}.jpg`;
}

/**
 * Normalises a picked photo for upload: downscale to <=1600px, re-encode as JPEG q0.7.
 * Phone photos are 2-6 MB (often HEIC on iOS); this shrinks them ~10x and guarantees a valid
 * `image/jpeg` + `.jpg` name regardless of picker URI quirks. Falls back to the original file
 * (with best-effort metadata) if the manipulator fails, so picking never gets blocked.
 */
export async function prepareImageForUpload(asset: PickedAsset, index: number): Promise<RNFile> {
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    const target = computeResizeTarget(asset.width, asset.height);
    if (target) context.resize(target);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: UPLOAD_IMAGE_JPEG_QUALITY,
    });
    return { uri: saved.uri, name: toJpegName(asset.fileName, index), type: "image/jpeg" };
  } catch {
    const ext = asset.uri.split(".").pop()?.toLowerCase();
    const safeExt = ext && /^[a-z0-9]{2,5}$/.test(ext) ? ext : "jpg";
    return {
      uri: asset.uri,
      name: asset.fileName ?? `image-${index}.${safeExt}`,
      type: asset.mimeType ?? (safeExt === "jpg" ? "image/jpeg" : `image/${safeExt}`),
    };
  }
}
