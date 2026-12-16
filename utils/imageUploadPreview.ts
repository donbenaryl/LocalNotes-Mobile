import { resolveImageUrl } from '@/utils/httpHelpers';

/** Existing photos first, then newly picked files, in thumbnail order. */
export function buildImagePreviewUris(
  existingUrls: readonly string[],
  newUris: readonly string[],
  resolve: (url: string) => string | null = resolveImageUrl,
): string[] {
  return [...existingUrls.map((url) => resolve(url) ?? url), ...newUris];
}
