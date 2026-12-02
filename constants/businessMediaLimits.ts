/** Mirrors LocalNotes-backend/businesses/media_limits.py */

export const BUSINESS_MEDIA_FREE = {
  maxImages: 5,
  maxPdfs: 1,
  maxImageBytes: 5 * 1024 * 1024,
  maxPdfBytes: 10 * 1024 * 1024,
} as const;

export const BUSINESS_MEDIA_PAID = {
  maxImages: 20,
  maxPdfs: 5,
  maxImageBytes: 10 * 1024 * 1024,
  maxPdfBytes: 10 * 1024 * 1024,
} as const;

export type BusinessMediaLimits = {
  maxImages: number;
  maxPdfs: number;
  maxImageBytes: number;
  maxPdfBytes: number;
  isPaid: boolean;
};

export function getBusinessMediaLimits(isPaid: boolean): BusinessMediaLimits {
  const base = isPaid ? BUSINESS_MEDIA_PAID : BUSINESS_MEDIA_FREE;
  return { ...base, isPaid };
}

export function formatMb(bytes: number): number {
  return Math.round(bytes / (1024 * 1024));
}
