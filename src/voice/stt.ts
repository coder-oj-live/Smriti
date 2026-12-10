/**
 * Thin wrapper over expo-speech-recognition. Every call here stays on-device:
 * `startListening` unconditionally sets `requiresOnDeviceRecognition: true` —
 * there is no code path in this file, or anywhere else in the app, that omits
 * that flag or attempts network-based recognition. If a device can't do
 * on-device recognition (see checkOnDeviceAvailability), voice input simply
 * doesn't offer itself on that device — it never silently falls back to the
 * network (CLAUDE.md: STT is on-device only).
 */

import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

export async function ensureSpeechPermission(): Promise<boolean> {
  try {
    const current = await ExpoSpeechRecognitionModule.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return requested.granted;
  } catch (error) {
    if (__DEV__) console.warn('[stt] permission check failed', error);
    return false;
  }
}

export type OnDeviceAvailability =
  | 'available'
  | 'no-recognizer' // this device has no on-device speech engine at all
  | 'locale-not-installed'; // it has one, but not for the requested locale

/**
 * Distinguishes two different root causes that both mean "can't listen right
 * now," because they need different messages and different device fixes:
 *   - 'no-recognizer': no on-device engine exists on this hardware at all
 *     (common on emulators / devices without Google Play Services or an
 *     up-to-date "Google"/Android System Intelligence app).
 *   - 'locale-not-installed': the engine exists, but this specific language's
 *     offline model isn't downloaded on this device.
 */
export async function checkOnDeviceAvailability(locale: string): Promise<OnDeviceAvailability> {
  try {
    if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
      if (__DEV__) {
        console.log('[stt] supportsOnDeviceRecognition() = false — no on-device recognizer on this device at all');
        logDiagnostics();
      }
      return 'no-recognizer';
    }

    const { locales, installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({});
    const available = installedLocales.includes(locale);
    if (__DEV__) {
      console.log(
        `[stt] locale check for "${locale}" -> installed=${available}`,
        `\n  installedLocales (offline-ready on this device): ${JSON.stringify(installedLocales)}`,
        `\n  all locales this service knows about: ${JSON.stringify(locales)}`,
      );
    }
    return available ? 'available' : 'locale-not-installed';
  } catch (error) {
    if (__DEV__) {
      console.warn('[stt] availability check threw — treating as no-recognizer', error);
      logDiagnostics();
    }
    return 'no-recognizer';
  }
}

/**
 * Dev-only diagnostics for telling "this specific device lacks the
 * capability" apart from "something in our code is wrong": lists every
 * speech-recognition service package Android knows about on this device.
 * An empty (or Google-less) list is strong evidence of a device/emulator
 * limitation, not a bug here — see CLAUDE.md's Phase 5 troubleshooting note.
 */
function logDiagnostics(): void {
  try {
    const services = ExpoSpeechRecognitionModule.getSpeechRecognitionServices();
    const defaultService = ExpoSpeechRecognitionModule.getDefaultRecognitionService();
    console.log(
      '[stt] diagnostics —',
      `registered speech services: ${JSON.stringify(services)};`,
      `default: ${JSON.stringify(defaultService)}`,
    );
  } catch (error) {
    console.warn('[stt] diagnostics call itself failed', error);
  }
}

/**
 * Android's default end-of-speech silence detection is aggressive enough on
 * some devices/OEMs to cut a session before the speaker has finished — or
 * even before they've started. These were previously unset (Android
 * defaults); set explicitly here, generous enough for a first-language name
 * spoken by an elder speaker. Tune if still too short/long in practice.
 */
const ANDROID_TIMING_OPTIONS = {
  /** Session won't be torn down before this many ms, regardless of silence. */
  EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 15000,
  /** Trailing silence after speech before the result is considered final. */
  EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
  /** Softer, slightly shorter threshold to avoid cutting mid-utterance pauses. */
  EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2500,
} as const;

export function startListening(locale: string): void {
  ExpoSpeechRecognitionModule.start({
    lang: locale,
    requiresOnDeviceRecognition: true,
    interimResults: false,
    continuous: false,
    androidIntentOptions: ANDROID_TIMING_OPTIONS,
  });
}

/** Cancel immediately, no final result — for cleanup (unmount, round change). */
export function abortListening(): void {
  try {
    ExpoSpeechRecognitionModule.abort();
  } catch {
    // no-op — nothing to abort
  }
}
