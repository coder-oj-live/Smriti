/**
 * Maps a patient's stored preferred_language (a bare ISO 639-1 code, e.g. 'as'
 * for Assamese — see PatientProfile) to a BCP-47 tag for the speech APIs.
 * expo-speech (TTS) accepts a bare-ish code fine; expo-speech-recognition
 * (STT) wants a real locale tag, hence this separate, explicit map rather than
 * guessing at a suffix.
 */
const SPEECH_LOCALE_MAP: Record<string, string> = {
  as: 'as-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
  en: 'en-IN',
};

/** Human-readable name for the "voice answers aren't available" message. */
const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  as: 'Assamese',
  hi: 'Hindi',
  bn: 'Bengali',
  en: 'English',
};

const FALLBACK_LOCALE = 'en-IN';

export function toSpeechLocale(preferredLanguage: string | undefined | null): string {
  if (!preferredLanguage) return FALLBACK_LOCALE;
  return SPEECH_LOCALE_MAP[preferredLanguage] ?? FALLBACK_LOCALE;
}

export function toLanguageDisplayName(preferredLanguage: string | undefined | null): string {
  if (!preferredLanguage) return 'this language';
  return LANGUAGE_DISPLAY_NAMES[preferredLanguage] ?? 'this language';
}
