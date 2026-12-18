import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import listService from "@/http/list-api/list.service";
import { INSIGHTS_STALE_TIME_MS } from "@/constants/queryCache";
import {
  FALLBACK_VIBE_OPTIONS,
  toVibeOptions,
  withSelectedVibes,
  type VibeOptions,
} from "@/utils/vibeOptions";

/** Real vibes ranked by usage; built-in vibes while loading or on error. */
export function useVibeOptions(selectedVibes: string[] = []): VibeOptions & { isLoading: boolean } {
  const { data, isLoading } = useQuery({
    queryKey: ["vibe-options"],
    queryFn: async () => {
      const response = await listService.fetchPopularVibes();
      return response.data?.data ?? null;
    },
    staleTime: INSIGHTS_STALE_TIME_MS,
  });

  const options = useMemo(
    () => withSelectedVibes(data ? toVibeOptions(data) : FALLBACK_VIBE_OPTIONS, selectedVibes),
    [data, selectedVibes],
  );

  return { ...options, isLoading };
}
