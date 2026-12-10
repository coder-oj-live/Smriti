import { sample, shuffle } from '@/engine';
import type { GameChoice, GameRound } from '@/engine';

import { MORNING_STEPS } from './steps';

function roundCount(difficulty: number): number {
  return Math.min(MORNING_STEPS.length - 1, 3 + Math.max(0, difficulty - 1));
}

/**
 * "Morning Path" — a series of "what comes next?" questions over a known
 * routine. Each round names the previous step and asks for the one that
 * follows. (Full drag-to-reorder is a Phase 4 enhancement.)
 */
export function buildMorningPathRounds(difficulty: number): GameRound[] {
  // Positions 1..n-1 can be "the next step"; pick distinct ones.
  const positions = shuffle(
    Array.from({ length: MORNING_STEPS.length - 1 }, (_, i) => i + 1),
  ).slice(0, roundCount(difficulty));

  return positions.map((pos, i): GameRound => {
    const prev = MORNING_STEPS[pos - 1];
    const answer = MORNING_STEPS[pos];
    const distractors = sample(MORNING_STEPS, 2, [prev, answer]);
    const choices: GameChoice[] = shuffle([
      { id: `mp-${pos}-correct`, label: answer, isCorrect: true },
      ...distractors.map((step, d) => ({ id: `mp-${pos}-d${d}`, label: step, isCorrect: false })),
    ]);

    const question = `After "${prev}", what comes next?`;
    return {
      id: `morning-${pos}-${i}`,
      kind: 'pick_one',
      prompt: question,
      speech: question,
      choices,
      errorTag: 'sequence',
      guideText: `After ${prev}, the next step is to ${answer}.`,
    };
  });
}
