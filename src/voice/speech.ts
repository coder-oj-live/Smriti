/**
 * Text-to-speech over expo-speech. The visible half of every prompt is always
 * on screen too (CLAUDE.md: voice + visual always paired), so this layer is
 * best-effort: if a native voice or the module itself is unavailable we log and
 * carry on rather than throwing into a game screen.
 */

import * as Speech from 'expo-speech';

/**
 * Preferred spoken language, IETF BCP 47. Comes from the patient profile
 * (`preferred_language`, e.g. 'as' for Assamese). If the device has no matching
 * voice, the OS falls back to its default voice on its own — we do not block on
 * it. Real Assamese audio prompts are a later revisit, not Phase 3.
 */
let preferredLanguage: string | undefined;

export function setPreferredLanguage(language: string | undefined): void {
  preferredLanguage = language || undefined;
}

/**
 * Phase 7: prefer a gentle, female-sounding hi-IN or en-IN voice for the
 * app's own spoken lines (prompts, feedback, reminders) — a warmer default
 * than whatever the device happens to pick.
 *
 * expo-speech's Voice type is `{ identifier, name, quality, language }` —
 * there is no structured gender field on any platform, so "sounds female" is
 * necessarily a heuristic: matching common naming patterns in the voice's
 * identifier/name (Android's Google-TTS identifiers often literally contain
 * "female"; well-known iOS/Android hi-IN and en-IN voice names are matched by
 * name). Best-effort, not a guarantee — logged either way so it's verifiable
 * on a real device.
 */
const PREFERRED_LANGUAGES = ['hi-IN', 'en-IN'];
const FEMALE_NAME_HINTS = [
  'female',
  'woman',
  // Known female voice names seen on Android/iOS for hi-IN / en-IN.
  'lekha',
  'kanya',
  'veena',
  'priya',
  'divya',
  'neha',
  'shreya',
];

type ResolvedVoice = { identifier: string; language: string } | 'device-default';

let resolvedVoice: ResolvedVoice | null = null;

function looksFemale(voice: Speech.Voice): boolean {
  const haystack = `${voice.identifier} ${voice.name}`.toLowerCase();
  return FEMALE_NAME_HINTS.some((hint) => haystack.includes(hint));
}

async function resolvePreferredVoice(): Promise<void> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    for (const lang of PREFERRED_LANGUAGES) {
      const candidates = voices.filter((v) =>
        v.language?.toLowerCase().startsWith(lang.toLowerCase()),
      );
      if (candidates.length === 0) continue;

      const female = candidates.find(looksFemale);
      const chosen = female ?? candidates[0];
      resolvedVoice = { identifier: chosen.identifier, language: chosen.language };
      if (__DEV__) {
        console.log(
          `[speech] preferred voice resolved: "${chosen.identifier}" (${chosen.language})` +
            (female ? ' — matched female-name heuristic' : ' — no female match; using first available for this language'),
        );
      }
      return;
    }
    resolvedVoice = 'device-default';
    if (__DEV__) {
      console.log('[speech] no hi-IN/en-IN voice found on this device — falling back to device default');
    }
  } catch (error) {
    resolvedVoice = 'device-default';
    if (__DEV__) console.warn('[speech] voice list unavailable — falling back to device default', error);
  }
}

// Kick off resolution once at module load. speak() stays synchronous — if the
// very first call happens before this resolves, it just uses the plain
// language fallback for that one utterance; every call after uses the result.
void resolvePreferredVoice();

type SpeakOptions = {
  /** Override the profile language for this one utterance. */
  language?: string;
  /** Called once speech finishes or fails (so callers can chain UI). */
  onSettled?: () => void;
};

/** Speak `text`. Interrupts anything already speaking. Never throws. */
export function speak(text: string, options: SpeakOptions = {}): void {
  const { language: languageOverride, onSettled } = options;
  try {
    Speech.stop().catch(() => {});

    // Only apply the resolved preferred voice when the caller hasn't asked
    // for a specific language override on this one call.
    const usePreferredVoice = !languageOverride && resolvedVoice && resolvedVoice !== 'device-default';
    const language = languageOverride ?? (usePreferredVoice ? undefined : preferredLanguage);

    Speech.speak(text, {
      language: usePreferredVoice ? (resolvedVoice as { language: string }).language : language,
      voice: usePreferredVoice ? (resolvedVoice as { identifier: string }).identifier : undefined,
      rate: 0.95, // a touch slower — easier to follow
      onDone: onSettled,
      onStopped: onSettled,
      onError: (error) => {
        if (__DEV__) console.warn('[speech] speak failed', error);
        onSettled?.();
      },
    });
  } catch (error) {
    if (__DEV__) console.warn('[speech] unavailable', error);
    onSettled?.();
  }
}

/** Stop any current + queued speech. Safe to call from cleanup. Never throws. */
export function stopSpeaking(): void {
  try {
    Speech.stop().catch(() => {});
  } catch {
    // no-op
  }
}
