import {
  buildDowngradeDTO,
  canSubmitDowngrade,
  downgradeErrorMessage,
  formatDowngradeDate,
  isBusinessQueryKey,
} from './downgrade';

describe('canSubmitDowngrade', () => {
  it('lets a Google or Apple-only account submit without a password', () => {
    expect(canSubmitDowngrade({ hasPassword: false, password: '' })).toBe(true);
  });

  it('requires a password when the account has one', () => {
    expect(canSubmitDowngrade({ hasPassword: true, password: '  ' })).toBe(false);
    expect(canSubmitDowngrade({ hasPassword: true, password: 'secret' })).toBe(true);
  });

  it('waits for the profile to load', () => {
    expect(canSubmitDowngrade({ hasPassword: undefined, password: 'secret' })).toBe(false);
  });
});

describe('buildDowngradeDTO', () => {
  it('omits the password for accounts without one', () => {
    expect(buildDowngradeDTO({ hasPassword: false, password: 'stale' })).toEqual({});
  });

  it('sends the password unaltered', () => {
    expect(buildDowngradeDTO({ hasPassword: true, password: ' a b ' })).toEqual({
      password: ' a b ',
    });
  });
});

describe('formatDowngradeDate', () => {
  it('formats a date', () => {
    expect(formatDowngradeDate('2027-03-15T12:00:00Z', 'en')).toContain('2027');
  });

  it('returns null when unknown or invalid', () => {
    expect(formatDowngradeDate(null, 'en')).toBeNull();
    expect(formatDowngradeDate('soon', 'en')).toBeNull();
  });
});

describe('downgradeErrorMessage', () => {
  it('shows the backend reason for a 4xx', () => {
    expect(
      downgradeErrorMessage({ message: 'Password is incorrect.', statusCode: 400 }, 'fallback'),
    ).toBe('Password is incorrect.');
  });

  it('hides transport and server text', () => {
    expect(downgradeErrorMessage({ message: 'Network Error' }, 'fallback')).toBe('fallback');
    expect(downgradeErrorMessage({ message: 'boom', statusCode: 502 }, 'fallback')).toBe(
      'fallback',
    );
  });
});

describe('isBusinessQueryKey', () => {
  it('matches only business data', () => {
    expect(isBusinessQueryKey(['business-info', '1'])).toBe(true);
    expect(isBusinessQueryKey(['profile-business-lists'])).toBe(true);
    expect(isBusinessQueryKey(['profile'])).toBe(false);
    expect(isBusinessQueryKey([1])).toBe(false);
  });
});
