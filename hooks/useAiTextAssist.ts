import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { getWebAppUrl } from '@/http/environment.config';
import { useBusinessStore } from '@/stores/useBusinessStore';
import { useToastStore } from '@/stores/useToastStore';
import { getErrorStatusCode } from '@/utils/aiCredits';
import {
  aiActionMode,
  canUndoAiEdit,
  clampToMaxLength,
  type AiEditSnapshot,
} from '@/utils/aiTextAssist';

interface UseAiTextAssistOptions {
  /** Current field text. */
  value: string;
  onChange: (next: string) => void;
  /** Calls the backend; receives the current text (empty = generate). Rejects with a StatusError. */
  request: (currentText: string) => Promise<string>;
  maxLength?: number;
  /** Extra blocker (e.g. "add a pick first"); the button is disabled while set. */
  blockedReason?: string | null;
  /** Monthly assists left, when known. At 0 the button is disabled. */
  remaining?: number | null;
}

/**
 * Shared "Write with AI / Polish / Undo" behaviour for one text field. Undo is single-level and
 * only offered while the field still holds the AI's output (manual edits drop it).
 */
export function useAiTextAssist({
  value,
  onChange,
  request,
  maxLength,
  blockedReason = null,
  remaining = null,
}: UseAiTextAssistOptions) {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);
  const hasBusiness = useBusinessStore((s) => Boolean(s.businessId));
  const [snapshot, setSnapshot] = useState<AiEditSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleError = useCallback(
    (error: unknown) => {
      const status = getErrorStatusCode(error);
      if (status === 403) {
        // Paid-only. Payments live on web only (see CLAUDE.md): hand off, never charge in-app.
        if (hasBusiness) {
          void Linking.openURL(`${getWebAppUrl()}/business/insights`);
        } else {
          showToast({ type: 'error', message: t('common.ai.paidOnly') });
        }
        return;
      }
      const message =
        error instanceof Error && status !== undefined && status < 500 && error.message
          ? error.message
          : t('common.ai.failed');
      showToast({ type: 'error', message });
    },
    [hasBusiness, showToast, t],
  );

  const run = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const result = clampToMaxLength((await request(value)).trim(), maxLength);
      if (!result) return;
      setSnapshot({ previous: value, applied: result });
      onChange(result);
    } catch (error) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  }, [handleError, isLoading, maxLength, onChange, request, value]);

  const undo = useCallback(() => {
    if (!snapshot || !canUndoAiEdit(snapshot, value)) return;
    onChange(snapshot.previous);
    setSnapshot(null);
  }, [onChange, snapshot, value]);

  const mode = aiActionMode(value);
  const atCap = remaining !== null && remaining < 1;
  const disabledReason = blockedReason ?? (atCap ? t('common.ai.capReached') : null);

  return {
    run,
    undo,
    isLoading,
    mode,
    canUndo: canUndoAiEdit(snapshot, value),
    disabled: disabledReason !== null,
    hint:
      disabledReason ??
      (remaining !== null ? t('common.ai.leftThisMonth', { count: remaining }) : undefined),
  };
}
