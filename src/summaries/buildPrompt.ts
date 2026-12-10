import { GAMES } from '@/engine';

import type { SessionStats } from './types';

export interface Prompt {
  system: string;
  user: string;
}

/**
 * Bakes the CLAUDE.md framing guardrail directly into the system prompt.
 * framingGuard.ts is the runtime backstop for when a model doesn't fully
 * comply — this is the first line of defence.
 */
const SYSTEM_PROMPT = `You write short caregiver updates about an elderly person's memory-game activity for a family member.

Rules, follow exactly:
- Write 2 to 3 short, warm sentences in plain language.
- Never use these words or anything like them: diagnosis, dementia, symptom, clinical, cognitive decline, decline, disease, disorder, condition, prognosis.
- Frame everything as engagement and recall patterns, never as a medical status.
- If something looks harder than usual, say it might be worth "a quick check-in" — never "seek treatment" or anything alarming.
- Do not invent facts beyond the numbers given below.
- Do not mention percentages or difficulty levels as numbers; describe them in words (e.g. "steadier", "a little slower").`;

function gameTitle(id: string): string {
  return GAMES.find((g) => g.id === id)?.title ?? id;
}

export function buildPrompt(stats: SessionStats): Prompt {
  const lines = [
    `Patient's first name: ${stats.patientFirstName}`,
    `Total sessions played recently: ${stats.totalPlays}`,
    stats.daysSinceLastPlay != null
      ? `Days since last played: ${stats.daysSinceLastPlay}`
      : 'Has not played yet',
    ...stats.byGame.map(
      (g) =>
        `Game "${gameTitle(g.gameId)}": played ${g.plays} time(s), average accuracy ${g.avgAccuracyPct}%, trend ${g.trend}`,
    ),
    stats.topErrorTags.length > 0
      ? `Most common difficulty tags: ${stats.topErrorTags.join(', ')}`
      : 'No notable difficulty pattern',
  ];

  return { system: SYSTEM_PROMPT, user: lines.join('\n') };
}
