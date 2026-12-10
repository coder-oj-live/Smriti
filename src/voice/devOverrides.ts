/**
 * Dev-only STT locale override — a quick way to verify the voice-input
 * *mechanism* itself (permissions, capture, recognition, matching) against a
 * locale this device actually has an offline model for, without that being
 * masked by a patient's language simply not being installed (e.g. Assamese,
 * which is not on every device — see CLAUDE.md's Phase 5 note).
 *
 * Note: if this device also fails `checkOnDeviceAvailability` with
 * 'no-recognizer' (no on-device engine at all — see stt.ts), this override
 * won't help either, regardless of locale — that's a device capability gap,
 * not a language one.
 *
 * Uses an env var rather than an in-file constant: editing a plain source
 * value and trusting Fast Refresh to pick it up is exactly the kind of thing
 * that's hard to confirm actually applied. An env var is loaded once at
 * Metro's boot, and the CLI PRINTS what it loaded — "env: export
 * EXPO_PUBLIC_STT_FORCE_LOCALE" — so there's an external, undeniable
 * confirmation the value is live before you even open the app.
 *
 * To use:
 *   1. Add to .env.local:  EXPO_PUBLIC_STT_FORCE_LOCALE=en-IN
 *      (use a locale your device's log showed in "installedLocales")
 *   2. Restart Metro: npx expo start --dev-client --clear
 *   3. Confirm the CLI printed EXPO_PUBLIC_STT_FORCE_LOCALE in its
 *      "env: export ..." line at boot.
 *   4. Test the mic. Metro will also log "[stt] DEV override active" on
 *      every use.
 *   5. Remove the line from .env.local when done.
 *
 * __DEV__ is always false in a release build, so this is dead code there
 * even if the env var were left set by mistake.
 */
export function applyDevLocaleOverride(locale: string): string {
  // Literal property access — required for Metro to inline this at build
  // time (see src/summaries/providers/*.ts for the same rule with the
  // Gemini/Groq keys).
  const forced = process.env.EXPO_PUBLIC_STT_FORCE_LOCALE;
  if (__DEV__ && forced) {
    // eslint-disable-next-line no-console
    console.log(`[stt] DEV override active (EXPO_PUBLIC_STT_FORCE_LOCALE): using "${forced}" instead of "${locale}"`);
    return forced;
  }
  return locale;
}
