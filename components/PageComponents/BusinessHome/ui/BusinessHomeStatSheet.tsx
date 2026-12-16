import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PeopleCard } from '@/components/PageComponents/People/PeopleCard';
import { ListCardDetailed } from '@/components/ui/ListCardDetailed';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { Modal } from '@/components/ui/Modal';
import {
  useBusinessHomeStatSheet,
  type BusinessHomeStatSheetItem,
} from '@/hooks/useBusinessHomeStatSheet';
import type { ListItemDAO } from '@/http/list-api/types';
import { useListDetailModalStore } from '@/stores/useListDetailModalStore';
import { withViewOrigin } from '@/utils/viewTracking';
import type { BusinessHomeStatKey } from '@/utils/businessHomeStatSheet';

/** iOS can't present another modal until this sheet has finished dismissing. */
const MODAL_HANDOFF_DELAY_MS = 350;

const TITLE_KEY: Record<BusinessHomeStatKey, string> = {
  views: 'businessHome.stats.sheet.viewsTitle',
  saves: 'businessHome.stats.sheet.savesTitle',
  redeemed: 'businessHome.stats.sheet.redeemedTitle',
  lists: 'businessHome.stats.sheet.listsTitle',
};

const EMPTY_KEY: Record<BusinessHomeStatKey, string> = {
  views: 'businessHome.stats.sheet.emptyViews',
  saves: 'businessHome.stats.sheet.emptySaves',
  redeemed: 'businessHome.stats.sheet.emptyRedeemed',
  lists: 'businessHome.stats.sheet.emptyLists',
};

interface BusinessHomeStatSheetProps {
  stat: BusinessHomeStatKey | null;
  businessId: string;
  dateFrom: string;
  dateTo: string;
  onClose: () => void;
}

export function BusinessHomeStatSheet({
  stat,
  businessId,
  dateFrom,
  dateTo,
  onClose,
}: BusinessHomeStatSheetProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const openList = useListDetailModalStore((s) => s.open);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [listHeight, setListHeight] = useState(0);
  const [heightStat, setHeightStat] = useState(stat);
  if (stat !== heightStat) {
    setHeightStat(stat);
    setListHeight(0);
  }
  const query = useBusinessHomeStatSheet({
    stat,
    businessId,
    dateFrom,
    dateTo,
    enabled: stat != null,
  });

  useEffect(
    () => () => {
      if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
    },
    [],
  );

  const afterClose = (action: () => void) => {
    onClose();
    if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
    handoffTimerRef.current = setTimeout(action, MODAL_HANDOFF_DELAY_MS);
  };

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  const openPerson = (userId: string) => {
    afterClose(() => {
      router.push(withViewOrigin(`/profile/${userId}`, 'other') as never);
    });
  };

  const openMentionedList = (list: ListItemDAO) => {
    afterClose(() => openList(list.id, 'other', list));
  };

  const renderItem = ({ item }: { item: BusinessHomeStatSheetItem }) => {
    if (item.kind === 'list') {
      return (
        <ListCardDetailed
          list={item.list}
          viewOrigin="other"
          onOpen={() => openMentionedList(item.list)}
        />
      );
    }
    return <PeopleCard data={item.person} onPress={() => openPerson(item.person.id)} />;
  };

  return (
    <Modal
      visible={stat != null}
      onClose={onClose}
      title={stat ? t(TITLE_KEY[stat]) : undefined}
      sheetMaxHeightRatio={0.85}
      avoidKeyboard={false}
    >
      {query.isLoading ? (
        <View className="items-center py-10">
          <ActivityIndicator color="#1A1714" />
        </View>
      ) : query.isError && items.length === 0 ? (
        <View className="items-center gap-3 py-8">
          <Text className="text-center font-geist text-sm text-gray-600 dark:text-dk-muted">
            {t('businessHome.stats.sheet.error')}
          </Text>
          <LocalNotesButton
            label={t('businessHome.stats.sheet.retry')}
            onPress={() => void query.refetch()}
            variant="light"
            size="xs"
            isWidthFull={false}
          />
        </View>
      ) : items.length === 0 ? (
        <Text className="py-8 text-center font-geist text-sm text-gray-500 dark:text-dk-muted">
          {stat ? t(EMPTY_KEY[stat]) : ''}
        </Text>
      ) : (
        <FlatList
          key={stat}
          data={items}
          keyExtractor={(item) => (item.kind === 'list' ? item.list.id : item.person.id)}
          style={{
            flexGrow: 0,
            flexShrink: 1,
            height: listHeight > 0 ? listHeight : undefined,
          }}
          contentContainerClassName="gap-2"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={(_width, height) => {
            setListHeight((current) => (current === height ? current : height));
          }}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator className="py-3" color="#1A1714" />
            ) : undefined
          }
          renderItem={renderItem}
        />
      )}
    </Modal>
  );
}
