/** Pure helpers for dictation: merging recognised speech into existing field text. */

/** Join existing text and a transcript with a single space (no leading space on empty text). */
export function appendTranscript(base: string, transcript: string): string {
  const spoken = transcript.trim();
  if (!spoken) return base;
  if (!base.trim()) return spoken;
  return /\s$/.test(base) ? `${base}${spoken}` : `${base} ${spoken}`;
}

/** BCP-47 tag for the recogniser from an app locale code ("en" -> "en-US"). */
export function toSpeechLocale(locale: string): string {
  if (locale.includes('-')) return locale;
  const defaults: Record<string, string> = {
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    pt: 'pt-BR',
  };
  return defaults[locale] ?? locale;
}

/** Normalise the recogniser's volume (-2..10, <=0 inaudible) to 0..1 for animations. */
export function normalizeVolume(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(1, value / 10);
}
