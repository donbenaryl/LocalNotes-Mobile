import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { useQuery } from '@tanstack/react-query';
import listService from '@/http/list-api/list.service';
import accountService from '@/http/account-api/account.services';
import { useCategories } from '@/hooks/useProfileList';
import { useListFormStore } from '@/stores/useListFormStore';
import { mapListItemDaoToFormData } from '@/utils/listPickMappers';
import type { searchUserDAO } from '@/http/account-api/types';

interface UseListEditHydrationResult {
  isLoading: boolean;
  isError: boolean;
  selectedUserDetails: searchUserDAO[];
  setSelectedUserDetails: Dispatch<SetStateAction<searchUserDAO[]>>;
}

async function resolveSharedUsers(userIds: string[]): Promise<searchUserDAO[]> {
  if (userIds.length === 0) return [];

  return Promise.all(
    userIds.map(async (userId) => {
      try {
        const response = await accountService.fetchOtherUser(userId);
        const profile = response.data?.data;
        if (profile) {
          return {
            id: userId,
            name: profile.name,
            username: profile.username,
            first_name: profile.first_name,
            last_name: profile.last_name,
            profile_image_url: profile.profile_image_url,
          };
        }
      } catch {
        // Fall back to showing the raw id if profile lookup fails.
      }
      return { id: userId, name: userId };
    }),
  );
}

export function useListEditHydration(
  listId?: string,
): UseListEditHydrationResult {
  const sourceListId = useListFormStore((s) => s.edit.sourceListId);
  const hydratedListUpdatedAt = useListFormStore((s) => s.edit.hydratedListUpdatedAt);
  const hydrateFromList = useListFormStore((s) => s.hydrateFromList);
  const specificUsers = useListFormStore((s) => s.edit.specificUsers);
  const { categories, isPending: categoriesLoading } = useCategories();
  const [selectedUserDetails, setSelectedUserDetails] = useState<
    searchUserDAO[]
  >([]);

  const {
    data: list,
    isPending: listLoading,
    isError,
  } = useQuery({
    queryKey: ['list-edit', listId],
    enabled: Boolean(listId),
    staleTime: 0,
    refetchOnMount: 'always',
    queryFn: async () => {
      const response = await listService.retrieveList(listId!);
      if (response.error) {
        throw new Error(response.error.message ?? 'Failed to load list');
      }
      return response.data?.data ?? null;
    },
  });

  useEffect(() => {
    if (!listId || !list || categoriesLoading) {
      return;
    }

    const listVersion = list.updated_at ?? list.created_at;
    const isAlreadyHydrated =
      sourceListId === listId && hydratedListUpdatedAt === listVersion;

    if (isAlreadyHydrated) {
      return;
    }

    hydrateFromList(listId, mapListItemDaoToFormData(list, categories), listVersion);
  }, [
    categories,
    categoriesLoading,
    hydrateFromList,
    hydratedListUpdatedAt,
    list,
    listId,
    sourceListId,
  ]);

  // Resolve user details from the store's ids, independent of hydration. This
  // survives the hydration effect re-running and the share step remounting.
  const isHydrated = Boolean(listId) && sourceListId === listId;

  useEffect(() => {
    if (!isHydrated) return;

    const known = new Set(selectedUserDetails.map((u) => u.id));
    const missing = specificUsers.filter((id) => !known.has(id));
    if (missing.length === 0) return;

    let cancelled = false;

    void resolveSharedUsers(missing).then((users) => {
      if (cancelled) return;
      setSelectedUserDetails((prev) => {
        const have = new Set(prev.map((u) => u.id));
        return [...prev, ...users.filter((u) => !have.has(u.id))];
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, specificUsers, selectedUserDetails]);

  const visibleUserDetails = useMemo(
    () =>
      isHydrated
        ? selectedUserDetails.filter((u) => specificUsers.includes(u.id))
        : selectedUserDetails,
    [isHydrated, selectedUserDetails, specificUsers],
  );

  return {
    isLoading: Boolean(listId) && (listLoading || categoriesLoading),
    isError,
    selectedUserDetails: visibleUserDetails,
    setSelectedUserDetails,
  };
}
