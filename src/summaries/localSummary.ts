import { GAMES, type ErrorTag } from '@/engine';

import type { CaregiverSummary, GameStat, SessionStats } from './types';

/**
 * Deterministic, on-device fallback. No network, no model — always available,
 * and the tier the chain lands on if Gemini and Groq both fail (see
 * getCaregiverSummary.ts). Same framing rules as the LLM prompt, enforced here
 * by construction rather than by instruction.
 */
export function localSummary(stats: SessionStats): CaregiverSummary {
  return {
    text: composeText(stats),
    source: 'local',
    generatedAt: new Date(),
  };
}

const TAG_PHRASES: Record<ErrorTag, string> = {
  face_recall: 'recognising faces',
  name_recall: 'remembering names',
  sequence: 'the order of the morning steps',
  voice_recall: 'matching voices',
};

function gameTitle(gameId: GameStat['gameId']): string {
  return GAMES.find((g) => g.id === gameId)?.title ?? gameId;
}

function recencyPhrase(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

function composeText(stats: SessionStats): string {
  const { patientFirstName: name, totalPlays, daysSinceLastPlay, byGame, topErrorTags } = stats;

  if (totalPlays === 0) {
    return `${name} hasn't played any games yet. Playing one together is a nice way to start.`;
  }

  const sentences: string[] = [];

  const playCount = totalPlays === 1 ? 'once' : `${totalPlays} times`;
  const recency = daysSinceLastPlay != null ? `, most recently ${recencyPhrase(daysSinceLastPlay)}` : '';
  sentences.push(`${name} has played ${playCount}${recency}.`);

  if (byGame.length >= 2) {
    const strongest = byGame.reduce((a, b) => (b.avgAccuracyPct > a.avgAccuracyPct ? b : a));
    const weakest = byGame.reduce((a, b) => (b.avgAccuracyPct < a.avgAccuracyPct ? b : a));
    if (strongest.avgAccuracyPct - weakest.avgAccuracyPct >= 15) {
      sentences.push(
        `Steadiest with "${gameTitle(strongest.gameId)}"; a little slower on "${gameTitle(weakest.gameId)}".`,
      );
    }
  }

  const improving = byGame.find((g) => g.trend === 'up');
  const softening = byGame.find((g) => g.trend === 'down');
  if (improving) {
    sentences.push(`Getting steadier with "${gameTitle(improving.gameId)}" lately.`);
  } else if (softening) {
    sentences.push(
      `"${gameTitle(softening.gameId)}" has felt a bit harder lately — might be worth a quick check-in.`,
    );
  }

  if (topErrorTags.length > 0) {
    sentences.push(`A little more time seems to help with ${TAG_PHRASES[topErrorTags[0]]}.`);
  }

  return sentences.join(' ');
}
