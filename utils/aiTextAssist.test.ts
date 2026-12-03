import {
  aiActionMode,
  canUndoAiEdit,
  clampToMaxLength,
  type AiEditSnapshot,
} from './aiTextAssist';

describe('aiTextAssist', () => {
  const snapshot: AiEditSnapshot = { previous: 'old note', applied: 'Polished note.' };

  it('allows undo only while the field still holds the AI text', () => {
    expect(canUndoAiEdit(null, 'anything')).toBe(false);
    expect(canUndoAiEdit(snapshot, 'Polished note.')).toBe(true);
    expect(canUndoAiEdit(snapshot, 'Polished note. edited')).toBe(false);
    expect(canUndoAiEdit(snapshot, 'old note')).toBe(false);
  });

  it('chooses polish vs write from the current value', () => {
    expect(aiActionMode('')).toBe('write');
    expect(aiActionMode('   ')).toBe('write');
    expect(aiActionMode('hi')).toBe('polish');
  });

  it('clamps to maxLength only when needed', () => {
    expect(clampToMaxLength('short', 10)).toBe('short');
    expect(clampToMaxLength('abcdefghij ', 8)).toBe('abcdefgh');
    expect(clampToMaxLength('keep', undefined)).toBe('keep');
  });
});
