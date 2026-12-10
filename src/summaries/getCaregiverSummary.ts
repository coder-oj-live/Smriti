import { getRecentSessionsForPatient } from '@/db/queries';

import { buildStats } from './buildStats';
import { localSummary } from './localSummary';
import { requestSummary } from './requestSummary';
import type { CaregiverSummary } from './types';

const HISTORY_WINDOW = 20;

/**
 * The full fallback chain: Gemini → Groq → on-device template. Only the last
 * tier is guaranteed to succeed, so this never throws — worst case, it
 * returns a `source: 'local'` summary built purely from the numbers already
 * on the device.
 */
export async function getCaregiverSummary(
  patientId: string,
  patientFirstName: string,
): Promise<CaregiverSummary> {
  const sessions = await getRecentSessionsForPatient(patientId, HISTORY_WINDOW);
  const stats = buildStats(patientFirstName, sessions);

  try {
    const { text, source } = await requestSummary(stats);
    return { text, source, generatedAt: new Date() };
  } catch (error) {
    if (__DEV__) {
      const message = error instanceof Error ? error.message : 'unknown error';
      console.warn(`[summaries] LLM chain exhausted, using local summary: ${message}`);
    }
    return localSummary(stats);
  }
}
