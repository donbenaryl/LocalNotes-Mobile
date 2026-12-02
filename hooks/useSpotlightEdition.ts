import { useQuery } from "@tanstack/react-query";
import spotlightService from "@/http/spotlight-api/spotlight.service";
import type { SpotlightEditionDAO, SpotlightEditionDQO } from "@/http/spotlight-api/type";
import { FEED_STALE_TIME_MS } from "@/constants/queryCache";

export interface SpotlightEditionOrigin {
  city?: string;
  latitude?: number;
  longitude?: number;
}

async function fetchSpotlightEdition(
  origin: SpotlightEditionOrigin,
): Promise<SpotlightEditionDAO | null> {
  const query: SpotlightEditionDQO = {};
  if (origin.city) query.city = origin.city;
  if (origin.latitude !== undefined && origin.longitude !== undefined) {
    query.latitude = origin.latitude;
    query.longitude = origin.longitude;
  }
  const response = await spotlightService.fetchEdition(
    Object.keys(query).length > 0 ? query : undefined,
  );

  if (response.error) {
    throw new Error(response.error.message);
  }

  return response.data?.data ?? null;
}

export function useSpotlightEdition(origin: SpotlightEditionOrigin, enabled = true) {
  const editionQuery = useQuery({
    queryKey: ["spotlight-edition", origin.city, origin.latitude, origin.longitude],
    queryFn: () => fetchSpotlightEdition(origin),
    staleTime: FEED_STALE_TIME_MS,
    enabled,
  });

  return {
    data: editionQuery.data ?? null,
    isLoading: editionQuery.isPending && editionQuery.data === undefined,
    isRefetching: editionQuery.isRefetching,
    error: editionQuery.error?.message ?? null,
    refetch: async () => {
      await editionQuery.refetch();
    },
  };
}
