import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BusinessHomeStatSheet } from './ui/BusinessHomeStatSheet';
import { BusinessHomeStatsGrid } from './ui/BusinessHomeStatsGrid';
import type { BusinessHomeStatKey } from '@/utils/businessHomeStatSheet';

export interface BusinessHomeToplineProps {
  views: string;
  saves: string;
  redeemed: string;
  lists: string;
  viewsChange: number;
  savesChange: number;
  redeemedChange: number;
  listsChange: number;
}

interface BusinessHomeToplineViewProps extends BusinessHomeToplineProps {
  businessId: string;
  dateFrom: string;
  dateTo: string;
}

export function BusinessHomeTopline({
  views,
  saves,
  redeemed,
  lists,
  viewsChange,
  savesChange,
  redeemedChange,
  listsChange,
  businessId,
  dateFrom,
  dateTo,
}: BusinessHomeToplineViewProps) {
  const { t } = useTranslation();
  const [openStat, setOpenStat] = useState<BusinessHomeStatKey | null>(null);

  const stats = [
    { key: 'views' as const, value: views, label: t('businessHome.stats.views'), change: viewsChange },
    { key: 'saves' as const, value: saves, label: t('businessHome.stats.saves'), change: savesChange },
    {
      key: 'redeemed' as const,
      value: redeemed,
      label: t('businessHome.stats.redeemed'),
      change: redeemedChange,
    },
    { key: 'lists' as const, value: lists, label: t('businessHome.stats.lists'), change: listsChange },
  ];

  return (
    <>
      <BusinessHomeStatsGrid
        items={stats}
        onPress={setOpenStat}
        className="mx-4 mt-2"
      />
      <BusinessHomeStatSheet
        stat={openStat}
        businessId={businessId}
        dateFrom={dateFrom}
        dateTo={dateTo}
        onClose={() => setOpenStat(null)}
      />
    </>
  );
}
