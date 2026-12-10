/**
 * Runtime safety net for the framing guardrail (CLAUDE.md): caregiver copy
 * must never use clinical/diagnostic language. The prompt in buildPrompt.ts
 * instructs the model not to, but a model can still slip — this check runs on
 * every LLM response before it's shown, and a violation is treated the same
 * as a provider failure (falls through to the next tier).
 *
 * Keep this word list in sync with scripts/check-no-red-state.mjs's
 * CAREGIVER_RULES, which scans source/prompt text for the same words.
 */
const BANNED_WORDS =
  /\b(diagnos\w*|dementia|symptom\w*|clinical|cognitive decline|decline|disease|disorder|condition|prognosis)\b/i;

export function violatesFraming(text: string): boolean {
  return BANNED_WORDS.test(text);
}
