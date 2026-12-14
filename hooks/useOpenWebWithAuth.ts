import { useCallback } from 'react';
import { Linking } from 'react-native';
import webHandoffService from '@/http/auth-api/handoff.service';
import { getWebAppUrl } from '@/http/environment.config';
import { useAuthStore } from '@/stores/useAuthStore';
import { resolveWebUrl, type MintHandoffCode } from '@/utils/webHandoff';

const mintHandoffCode: MintHandoffCode = async (next) => {
  const { data, error } = await webHandoffService.createHandoff(next);
  return error ? null : (data?.data?.code ?? null);
};

/**
 * Opens a web app `path` (e.g. `/business/insights?branch=1`) in the browser,
 * signing the user in via a one-time handoff code when possible. Resolves
 * false if the URL could not be opened. Payments stay on web (see CLAUDE.md).
 */
export function useOpenWebWithAuth() {
  return useCallback(async (path: string): Promise<boolean> => {
    const hasSession = Boolean(useAuthStore.getState().token);
    const url = await resolveWebUrl(getWebAppUrl(), path, hasSession ? mintHandoffCode : null);
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) return false;
    await Linking.openURL(url);
    return true;
  }, []);
}
