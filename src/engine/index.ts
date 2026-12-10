/**
 * Game/recall engine — round orchestration, scoring of engagement and recall
 * patterns, and persistence to the local game_sessions table.
 *
 * Never surface a red/error/"wrong" state: incorrect answers get a gentle
 * spoken correction and the session moves on (CLAUDE.md). This is enforced in
 * the type layer (no failure variant in RoundOutcome) and in useGame, which
 * owns every answer.
 */

export * from './types';
export * from './scoring';
export { shuffle, sample } from './shuffle';
export { matchSpokenAnswer } from './matchSpokenAnswer';
export { GAMES, getGame, isGameId } from './registry';
export { useGame } from './useGame';
export type { GamePhase, UseGame, FeedbackKind } from './useGame';
export { persistGameSession } from './persistGameSession';
export {
  computeStartingDifficulty,
  DEFAULT_DIFFICULTY,
  WINDOW_SIZE,
  AGREEMENT_THRESHOLD,
} from './difficulty';
export type { DifficultySample } from './difficulty';
export { useStartingDifficulty } from './useStartingDifficulty';
export { computeDayStreak, toDayKey } from './streak';
