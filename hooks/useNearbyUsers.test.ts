/**
 * No hook renderer is installed, so React, TanStack Query and the hook's
 * dependencies are stubbed and the hook is called directly.
 */
import { useNearbyUsers } from './useNearbyUsers';

const mockRefetch = jest.fn();

jest.mock('react', () => ({
  useMemo: (fn: () => unknown) => fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: [{ id: 'me' }, { id: 'other' }],
    isLoading: false,
    isRefetching: true,
    error: null,
    refetch: mockRefetch,
  }),
}));

jest.mock('@/http/account-api/account.services', () => ({
  __esModule: true,
  default: { searchPeople: jest.fn() },
}));

jest.mock('@/hooks/useUserCoordinates', () => ({
  useUserCoordinates: () => ({
    coordinates: { latitude: 1, longitude: 2, source: 'device' },
    isLoading: false,
    error: null,
  }),
}));

jest.mock('@/stores/useAuthStore', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: 'me' } }),
}));

describe('useNearbyUsers', () => {
  it('exposes refetch and isRefetching for pull-to-refresh', () => {
    const result = useNearbyUsers();
    expect(result.refetch).toBe(mockRefetch);
    expect(result.isRefetching).toBe(true);
  });

  it('filters out the current user', () => {
    const result = useNearbyUsers();
    expect(result.users.map((u) => u.id)).toEqual(['other']);
  });
});
