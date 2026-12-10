/**
 * Voice + haptics — the non-visual half of every paired cue. TTS via
 * expo-speech, physical feedback via expo-haptics, STT via
 * expo-speech-recognition. On-device only, including STT: voice answers only
 * activate with `requiresOnDeviceRecognition: true`, and only once
 * getSupportedLocales() confirms an offline model is installed for the
 * patient's language — never a silent network fallback (see stt.ts).
 */

export { speak, stopSpeaking, setPreferredLanguage } from './speech';
export { successCue, guideCue, selectCue } from './haptics';
export { toSpeechLocale, toLanguageDisplayName } from './locales';
export { ensureSpeechPermission, checkOnDeviceAvailability } from './stt';
export type { OnDeviceAvailability } from './stt';
export { useSpeechToText } from './useSpeechToText';
export type { SttState } from './useSpeechToText';
export { applyDevLocaleOverride } from './devOverrides';
