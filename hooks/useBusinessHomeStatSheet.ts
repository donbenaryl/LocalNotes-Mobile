import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';
import businessService from '@/http/business-api/business.service';
import type { ListItemDAO } from '@/http/list-api/types';
import type { HttpServiceResolverData, HttpServiceResolverError } from '@/http';
import type { UnifiedSearchPersonDAO } from '@/http/search-api/type';
import {
  businessHomeStatAudience,
  type BusinessHomeStatKey,
} from '@/utils/businessHomeStatSheet';

export type BusinessHomeStatSheetItem =
  | { kind: 'person'; person: UnifiedSearchPersonDAO }
  | { kind: 'list'; list: ListItemDAO };

type StatSheetPage = {
  items: BusinessHomeStatSheetItem[];
  next: number | null;
};

function pageFrom<T>(
  response: {
    data: HttpServiceResolverData<T[]> | null;
    error: HttpServiceResolverError | null;
  },
  toItem: (row: T) => BusinessHomeStatSheetItem,
): StatSheetPage {
  if (response.error) throw new Error(response.error.message);
  return {
    items: (response.data?.data ?? []).map(toItem),
    next: response.data?.pagination?.next ?? null,
  };
}

async function fetchStatPage(
  businessId: string,
  stat: BusinessHomeStatKey,
  page: number,
  dateFrom: string,
  dateTo: string,
): Promise<StatSheetPage> {
  const params = { date_from: dateFrom, date_to: dateTo, page };
  const audience = businessHomeStatAudience(stat);
  if (audience === 'lists') {
    return pageFrom(await businessService.getListsStats(businessId, params), (list) => ({
      kind: 'list',
      list,
    }));
  }
  const response =
    audience === 'viewers'
      ? await businessService.getViewersStats(businessId, params)
      : audience === 'savers'
        ? await businessService.getSaversStats(businessId, params)
        : await businessService.getRedeemersStats(businessId, params);
  return pageFrom(response, (person) => ({ kind: 'person', person }));
}

export function useBusinessHomeStatSheet(options: {
  stat: BusinessHomeStatKey | null;
  businessId: string;
  dateFrom: string;
  dateTo: string;
  enabled: boolean;
}) {
  const { stat, businessId, dateFrom, dateTo, enabled } = options;
  return useInfiniteQuery<
    StatSheetPage,
    Error,
    InfiniteData<StatSheetPage, number>,
    readonly unknown[],
    number
  >({
    queryKey: ['business-home-stat-sheet', businessId, stat, dateFrom, dateTo],
    enabled: enabled && Boolean(businessId) && stat != null,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      if (!stat) throw new Error('No stat selected');
      return fetchStatPage(businessId, stat, pageParam, dateFrom, dateTo);
    },
    getNextPageParam: (last) => last.next ?? undefined,
  });
}
