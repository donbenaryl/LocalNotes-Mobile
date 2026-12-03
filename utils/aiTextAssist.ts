/**
 * Pure helpers for the "Write with AI / Polish / Undo" field assist. Kept free of React so the
 * undo rules are unit-testable.
 */

/** What an AI edit replaced (`previous`) and what it wrote (`applied`). */
export interface AiEditSnapshot {
  previous: string;
  applied: string;
}

/** Undo is only offered while the field still holds exactly what the AI wrote. */
export function canUndoAiEdit(snapshot: AiEditSnapshot | null, currentValue: string): boolean {
  return snapshot !== null && currentValue === snapshot.applied;
}

/** "Polish" when the user already wrote something, "Write with AI" otherwise. */
export function aiActionMode(value: string): 'polish' | 'write' {
  return value.trim().length > 0 ? 'polish' : 'write';
}

/** Hard-trim to a field's `maxLength` (the server already clamps; this is a safety net). */
export function clampToMaxLength(text: string, maxLength?: number): string {
  if (!maxLength || text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd();
}
