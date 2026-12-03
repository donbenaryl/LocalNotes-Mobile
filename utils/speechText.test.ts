import { appendTranscript, normalizeVolume, toSpeechLocale } from './speechText';

describe('speechText', () => {
  it('appends a transcript with one separating space', () => {
    expect(appendTranscript('', ' hello ')).toBe('hello');
    expect(appendTranscript('Great', 'coffee')).toBe('Great coffee');
    expect(appendTranscript('Great ', 'coffee')).toBe('Great coffee');
    expect(appendTranscript('Great', '   ')).toBe('Great');
  });

  it('maps app locales to speech locales', () => {
    expect(toSpeechLocale('en')).toBe('en-US');
    expect(toSpeechLocale('fr-CA')).toBe('fr-CA');
    expect(toSpeechLocale('xx')).toBe('xx');
  });

  it('normalises volume into 0..1', () => {
    expect(normalizeVolume(-2)).toBe(0);
    expect(normalizeVolume(5)).toBe(0.5);
    expect(normalizeVolume(40)).toBe(1);
    expect(normalizeVolume(Number.NaN)).toBe(0);
  });
});
