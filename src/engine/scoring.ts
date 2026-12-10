/**
 * Pure scoring helpers. No React, no DB, no side effects — easy to reason about
 * and (later) unit test.
 */

import type { ErrorTag, GameResult, RoundLog } from './types';

export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 5;

/** Share of rounds answered on the first try, 0–100, rounded. */
export function accuracyPct(rounds: RoundLog[]): number {
  if (rounds.length === 0) return 0;
  const firstTry = rounds.filter((r) => r.outcome === 'first_try').length;
  return Math.round((firstTry / rounds.length) * 100);
}

/** Mean response time across all rounds, in ms, rounded. */
export function avgResponseMs(rounds: RoundLog[]): number {
  if (rounds.length === 0) return 0;
  const total = rounds.reduce((sum, r) => sum + r.responseMs, 0);
  return Math.round(total / rounds.length);
}

/** Ordered list of error tags from guided rounds (duplicates kept, as in seed). */
export function collectErrorTags(rounds: RoundLog[]): ErrorTag[] {
  return rounds
    .filter((r): r is RoundLog & { tag: ErrorTag } => r.outcome === 'guided' && r.tag != null)
    .map((r) => r.tag);
}

/**
 * One-step difficulty nudge for next time: up when the player is cruising,
 * down when it was clearly a struggle, otherwise hold. Clamped to [1, 5].
 * (A fuller adaptive model is Phase 4.)
 */
export function nextDifficulty(current: number, accuracy: number): number {
  let next = current;
  if (accuracy >= 85) next = current + 1;
  else if (accuracy <= 40) next = current - 1;
  return Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, next));
}

/** Assemble the final GameResult from the per-round log. */
export function buildGameResult(params: {
  gameType: GameResult['gameType'];
  startedAt: Date;
  completedAt: Date;
  difficultyLevel: number;
  rounds: RoundLog[];
}): GameResult {
  const { gameType, startedAt, completedAt, difficultyLevel, rounds } = params;
  const accuracy = accuracyPct(rounds);
  return {
    gameType,
    startedAt,
    completedAt,
    accuracyPct: accuracy,
    avgResponseMs: avgResponseMs(rounds),
    errorTags: JSON.stringify(collectErrorTags(rounds)),
    difficultyLevel,
    nextDifficultyLevel: nextDifficulty(difficultyLevel, accuracy),
    rounds,
  };
}
