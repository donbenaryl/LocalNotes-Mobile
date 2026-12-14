/**
 * No component/hook renderer is installed, so React and TanStack Query are
 * stubbed: we capture the permission callback and the `queryFn` and exercise
 * the contact → E.164 → SHA-256 → match pipeline directly.
 */
const mockSetPermission = jest.fn();
const mockSetCanAskAgain = jest.fn();
let mockUseStateCalls = 0;
let mockQueryOptions: {
  queryKey: unknown[];
  enabled: boolean;
  queryFn: () => Promise<unknown[]>;
} | null = null;
let mockPermissionValue: 'pending' | 'granted' | 'denied' = 'granted';

jest.mock('react', () => ({
  useState: (initial: unknown) => {
    const idx = mockUseStateCalls++ % 2;
    return idx === 0
      ? [mockPermissionValue, mockSetPermission]
      : [initial, mockSetCanAskAgain];
  },
  useEffect: jest.fn(),
  useCallback: (fn: unknown) => fn,
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: (options: typeof mockQueryOptions) => {
    mockQueryOptions = options;
    return { data: undefined, isLoading: false, error: null, refetch: jest.fn() };
  },
}));

const mockGetAllDetails = jest.fn();
const mockRequestPermissions = jest.fn();
jest.mock('expo-contacts', () => ({
  Contact: { getAllDetails: (...a: unknown[]) => mockGetAllDetails(...a) },
  ContactField: { FULL_NAME: 'fullName', PHONES: 'phones' },
  requestPermissionsAsync: (...a: unknown[]) => mockRequestPermissions(...a),
}));

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { HEX: 'hex' },
  digestStringAsync: jest.fn(async (_alg: string, value: string) => `HASH${value}`.toUpperCase()),
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ regionCode: 'US' }],
}));

const mockMatchContacts = jest.fn();
jest.mock('@/http/account-api/account.services', () => ({
  __esModule: true,
  default: { matchContacts: (...a: unknown[]) => mockMatchContacts(...a) },
}));

import { useContactUsers } from './useContactUsers';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const US_A = '+14155552671';
const US_B = '+14155552672';

function person(id: string, matchedHash: string) {
  return { id, name: id, matched_hash: matchedHash };
}

async function runQuery() {
  mockUseStateCalls = 0;
  useContactUsers();
  return mockQueryOptions!.queryFn();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseStateCalls = 0;
  mockQueryOptions = null;
  mockPermissionValue = 'granted';
});

describe('useContactUsers permission handling', () => {
  it('marks granted when permission is granted', async () => {
    mockRequestPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
    mockUseStateCalls = 0;
    const result = useContactUsers();
    await result.requestPermission();
    expect(mockSetCanAskAgain).toHaveBeenCalledWith(true);
    expect(mockSetPermission).toHaveBeenCalledWith('granted');
  });

  it('marks denied and preserves canAskAgain=false', async () => {
    mockRequestPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    mockUseStateCalls = 0;
    await useContactUsers().requestPermission();
    expect(mockSetCanAskAgain).toHaveBeenCalledWith(false);
    expect(mockSetPermission).toHaveBeenCalledWith('denied');
  });

  it('treats a thrown permission request as denied and not re-askable', async () => {
    mockRequestPermissions.mockRejectedValue(new Error('boom'));
    mockUseStateCalls = 0;
    await useContactUsers().requestPermission();
    expect(mockSetCanAskAgain).toHaveBeenCalledWith(false);
    expect(mockSetPermission).toHaveBeenCalledWith('denied');
  });

  it('only enables the query once permission is granted', () => {
    mockPermissionValue = 'denied';
    mockUseStateCalls = 0;
    useContactUsers();
    expect(mockQueryOptions!.enabled).toBe(false);
    mockPermissionValue = 'granted';
    mockUseStateCalls = 0;
    useContactUsers();
    expect(mockQueryOptions!.enabled).toBe(true);
  });

  it('reports loading while permission is pending', () => {
    mockPermissionValue = 'pending';
    mockUseStateCalls = 0;
    expect(useContactUsers().isLoading).toBe(true);
  });

  it('uses the region of the user\'s own phone for the query key', () => {
    mockUseStateCalls = 0;
    useContactUsers('+442079460958');
    expect(mockQueryOptions!.queryKey).toEqual(['contactUsers', 'GB']);
  });

  it('falls back to the device region when own phone is missing', () => {
    mockUseStateCalls = 0;
    useContactUsers(null);
    expect(mockQueryOptions!.queryKey).toEqual(['contactUsers', 'US']);
  });
});

describe('useContactUsers queryFn', () => {
  it('returns [] without hitting the API when no contact has a valid number', async () => {
    mockGetAllDetails.mockResolvedValue([
      { fullName: 'No Phone' },
      { fullName: 'Junk', phones: [{ number: 'abc' }, { number: '' }] },
    ]);
    expect(await runQuery()).toEqual([]);
    expect(mockMatchContacts).not.toHaveBeenCalled();
  });

  it('sends lowercase SHA-256 hashes (never raw numbers) and attaches contact names', async () => {
    mockGetAllDetails.mockResolvedValue([
      { fullName: 'Alice', phones: [{ number: '(415) 555-2671' }] },
    ]);
    mockMatchContacts.mockResolvedValue({
      data: { data: [person('u1', `hash${US_A}`.toLowerCase())] },
    });

    const users = await runQuery();

    const sent = mockMatchContacts.mock.calls[0][0].hashes as string[];
    expect(sent).toEqual([`hash${US_A}`.toLowerCase()]);
    expect(sent.join('')).not.toContain('(415)');
    expect(users).toEqual([
      expect.objectContaining({ id: 'u1', contactName: 'Alice' }),
    ]);
  });

  it('dedupes the same number across contacts, keeping the first name', async () => {
    mockGetAllDetails.mockResolvedValue([
      { fullName: 'First', phones: [{ number: '+1 415 555 2671' }] },
      { fullName: 'Second', phones: [{ number: '415-555-2671' }] },
    ]);
    mockMatchContacts.mockResolvedValue({
      data: { data: [person('u1', `hash${US_A}`.toLowerCase())] },
    });
    const users = (await runQuery()) as { contactName?: string }[];
    expect(mockMatchContacts.mock.calls[0][0].hashes).toHaveLength(1);
    expect(users[0].contactName).toBe('First');
  });

  it('leaves contactName undefined when the contact has no full name', async () => {
    mockGetAllDetails.mockResolvedValue([{ fullName: '', phones: [{ number: US_A }] }]);
    mockMatchContacts.mockResolvedValue({
      data: { data: [person('u1', `hash${US_A}`.toLowerCase())] },
    });
    const users = (await runQuery()) as { contactName?: string }[];
    expect(users[0].contactName).toBeUndefined();
  });

  it('dedupes matched users by id', async () => {
    mockGetAllDetails.mockResolvedValue([
      { fullName: 'A', phones: [{ number: US_A }] },
      { fullName: 'B', phones: [{ number: US_B }] },
    ]);
    mockMatchContacts.mockResolvedValue({
      data: {
        data: [
          person('same', `hash${US_A}`.toLowerCase()),
          person('same', `hash${US_B}`.toLowerCase()),
        ],
      },
    });
    expect(await runQuery()).toHaveLength(1);
  });

  it('chunks match requests at 1000 hashes', async () => {
    // 1,005 distinct valid US numbers: +1 415 555 0000-style is invalid, use 212 area with varied lines.
    const phones: { number: string }[] = [];
    for (let i = 0; phones.length < 1005 && i < 10000; i++) {
      const line = String(i).padStart(4, '0');
      phones.push({ number: `+1212555${line}` });
    }
    mockGetAllDetails.mockResolvedValue([{ fullName: 'Bulk', phones }]);
    mockMatchContacts.mockResolvedValue({ data: { data: [] } });
    await runQuery();
    const sizes = mockMatchContacts.mock.calls.map((c) => c[0].hashes.length);
    expect(sizes.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(1000);
    if (sizes.length > 1) expect(sizes[0]).toBe(1000);
  });

  it('throws the API error message when matching fails', async () => {
    mockGetAllDetails.mockResolvedValue([{ fullName: 'A', phones: [{ number: US_A }] }]);
    mockMatchContacts.mockResolvedValue({
      error: { statusCode: 429, message: 'Too many requests' },
    });
    await expect(runQuery()).rejects.toThrow('Too many requests');
  });

  it('propagates failures reading the address book', async () => {
    mockGetAllDetails.mockRejectedValue(new Error('read failed'));
    await expect(runQuery()).rejects.toThrow('read failed');
  });

  it('tolerates a response with no data', async () => {
    mockGetAllDetails.mockResolvedValue([{ fullName: 'A', phones: [{ number: US_A }] }]);
    mockMatchContacts.mockResolvedValue({});
    expect(await runQuery()).toEqual([]);
  });
});
