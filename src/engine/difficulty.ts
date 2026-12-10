/**
 * The adaptive difficulty engine. Builds on scoring.ts's single-session nudge
 * (nextDifficulty) by looking at a short rolling window per (patient, game
 * type) so one lucky or unlucky round can't flip the level. Pure — no DB, no
 * React — same testability as scoring.ts.
 */

import { MAX_DIFFICULTY, MIN_DIFFICULTY, nextDifficulty } from './scoring';

export const DEFAULT_DIFFICULTY = 2;
/** How many recent sessions of this game feed the decision. */
export const WINDOW_SIZE = 3;
/** Of the sessions in the window, how many must agree to move a level. */
export const AGREEMENT_THRESHOLD = 2;

export interface DifficultySample {
  difficultyLevel: number;
  accuracyPct: number;
}

/**
 * Decide the difficulty to start the next session at.
 *
 * `history` is the patient's most recent sessions of one game type, newest
 * first (at most WINDOW_SIZE of them). Each becomes a vote — the direction
 * nextDifficulty() would have nudged that session (-1, 0, or +1). The level
 * moves one step from the most recent session only when at least
 * AGREEMENT_THRESHOLD of the votes agree on the same non-zero direction;
 * otherwise it holds. No history at all (first play of this game) starts at
 * DEFAULT_DIFFICULTY.
 */
export function computeStartingDifficulty(history: DifficultySample[]): number {
  if (history.length === 0) return DEFAULT_DIFFICULTY;

  const window = history.slice(0, WINDOW_SIZE);
  const mostRecentLevel = window[0].difficultyLevel;

  const votes = window.map(
    (s) => Math.sign(nextDifficulty(s.difficultyLevel, s.accuracyPct) - s.difficultyLevel),
  );
  const upVotes = votes.filter((v) => v > 0).length;
  const downVotes = votes.filter((v) => v < 0).length;

  let direction = 0;
  if (upVotes >= AGREEMENT_THRESHOLD) direction = 1;
  else if (downVotes >= AGREEMENT_THRESHOLD) direction = -1;

  return Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, mostRecentLevel + direction));
}
