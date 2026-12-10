import { buildPrompt } from './buildPrompt';
import { violatesFraming } from './framingGuard';
import { callGemini } from './providers/gemini';
import { callGroq } from './providers/groq';
import type { SessionStats, SummarySource } from './types';

/**
 * Gemini → Groq, in order. Each attempt is also checked against the framing
 * guardrail — a compliant-looking response that still slips a banned word is
 * treated exactly like a failure, moving on to the next provider (and from
 * here, up to getCaregiverSummary.ts's local-template tier).
 *
 * Logs (dev-only) never include the request itself, only which provider was
 * tried and a short failure reason — see providers/shared.ts.
 */
export async function requestSummary(
  stats: SessionStats,
): Promise<{ text: string; source: SummarySource }> {
  const prompt = buildPrompt(stats);

  const attempts: Array<{ source: SummarySource; call: () => Promise<string> }> = [
    { source: 'gemini', call: () => callGemini(prompt) },
    { source: 'groq', call: () => callGroq(prompt) },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      const text = await attempt.call();
      if (violatesFraming(text)) {
        if (__DEV__) {
          console.warn(`[summaries] ${attempt.source} response failed the framing guard`);
        }
        continue;
      }
      return { text, source: attempt.source };
    } catch (error) {
      lastError = error;
      if (__DEV__) {
        const message = error instanceof Error ? error.message : 'unknown error';
        console.warn(`[summaries] ${attempt.source} failed: ${message}`);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All LLM providers failed');
}
