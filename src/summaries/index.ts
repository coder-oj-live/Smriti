/**
 * Caregiver summaries — Gemini → Groq → on-device template. Never shows raw
 * scores or clinical framing (CLAUDE.md); see getCaregiverSummary.ts for the
 * fallback chain and framingGuard.ts for the runtime language check.
 *
 * The Gemini/Groq keys are bundled in the app (EXPO_PUBLIC_*) as a deliberate
 * hackathon-scope tradeoff — see CLAUDE.md's Phase 4 note. A server-mediated
 * version (Supabase Edge Function) can replace providers/gemini.ts and
 * providers/groq.ts later without touching any other file in this folder.
 */

export type { SessionStats, GameStat, Trend, CaregiverSummary, SummarySource } from './types';
export { buildStats } from './buildStats';
export { localSummary } from './localSummary';
export { requestSummary } from './requestSummary';
export { getCaregiverSummary } from './getCaregiverSummary';
export { violatesFraming } from './framingGuard';
