import { SaveError, runSave, saveErrorMessage, unwrapResult } from './saveToast';

function makeNotify() {
  return { success: jest.fn(), error: jest.fn() };
}

describe('saveErrorMessage', () => {
  it('falls back when there is no error', () => {
    expect(saveErrorMessage(null, 'fb')).toBe('fb');
  });
  it('uses the server message for 4xx', () => {
    expect(saveErrorMessage({ message: 'Name taken', statusCode: 400 }, 'fb')).toBe('Name taken');
  });
  it('falls back for 5xx, generic and empty messages', () => {
    expect(saveErrorMessage({ message: 'Boom', statusCode: 500 }, 'fb')).toBe('fb');
    expect(saveErrorMessage({ message: 'Request failed. Please try again later', statusCode: 400 }, 'fb')).toBe('fb');
    expect(saveErrorMessage({ message: '  ', statusCode: 400 }, 'fb')).toBe('fb');
  });
  it('falls back for plain thrown errors', () => {
    expect(saveErrorMessage(new Error('oops'), 'fb')).toBe('fb');
  });
});

describe('unwrapResult', () => {
  it('returns the result when there is no error', () => {
    const res = { data: 1, error: null };
    expect(unwrapResult(res, 'fb')).toBe(res);
  });
  it('throws a SaveError carrying the status code', () => {
    expect.assertions(3);
    try {
      unwrapResult({ error: { message: 'Bad', statusCode: 422 } }, 'fb');
    } catch (e) {
      expect(e).toBeInstanceOf(SaveError);
      expect((e as SaveError).message).toBe('Bad');
      expect((e as SaveError).statusCode).toBe(422);
    }
  });
});

describe('runSave', () => {
  it('toasts success and returns true', async () => {
    const notify = makeNotify();
    const ok = await runSave(async () => ({ error: null }), {
      notify,
      successMessage: 'Saved',
      errorMessage: 'Failed',
    });
    expect(ok).toBe(true);
    expect(notify.success).toHaveBeenCalledWith('Saved');
    expect(notify.error).not.toHaveBeenCalled();
  });

  it('toasts the fallback when the API returns an error', async () => {
    const notify = makeNotify();
    const ok = await runSave(
      async () => ({ error: { message: 'Server exploded', statusCode: 500 } }),
      { notify, successMessage: 'Saved', errorMessage: 'Failed' },
    );
    expect(ok).toBe(false);
    expect(notify.error).toHaveBeenCalledWith('Failed');
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('toasts the server message for 4xx', async () => {
    const notify = makeNotify();
    await runSave(async () => ({ error: { message: 'Too long', statusCode: 400 } }), {
      notify,
      errorMessage: 'Failed',
    });
    expect(notify.error).toHaveBeenCalledWith('Too long');
  });

  it('toasts the fallback when the action throws', async () => {
    const notify = makeNotify();
    const ok = await runSave(
      async () => {
        throw new Error('network');
      },
      { notify, errorMessage: 'Failed' },
    );
    expect(ok).toBe(false);
    expect(notify.error).toHaveBeenCalledWith('Failed');
  });

  it('does not toast success when no success message is given', async () => {
    const notify = makeNotify();
    await runSave(async () => ({ error: null }), { notify, errorMessage: 'Failed' });
    expect(notify.success).not.toHaveBeenCalled();
  });
});
