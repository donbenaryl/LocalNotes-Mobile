import type { Location } from "@/http/list-api/types";
import { formatCity } from "@/utils/location";
import { getDominantPersonalityColor } from "@/utils/personalityRing";

export function formatListLocation(location?: Location | null): string {
  return formatCity(location);
}

export function getDominantPersonalityTextColor(
  personalityColor?: Record<string, number> | null,
): string {
  return getDominantPersonalityColor(personalityColor);
}
