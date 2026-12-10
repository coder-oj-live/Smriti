import { useEffect, useState } from 'react';

import { getRecentSessions } from '@/db/queries';

import { computeStartingDifficulty, DEFAULT_DIFFICULTY, WINDOW_SIZE } from './difficulty';
import type { GameId } from './types';

/**
 * Resolves the difficulty this patient should start `gameId` at, based on
 * their recent history of that game. Returns DEFAULT_DIFFICULTY until the
 * query resolves (first paint), then the computed level.
 *
 * Pass a changing `refreshKey` (e.g. a "play again" counter) to force a
 * re-read of the history — the session that was just persisted otherwise
 * wouldn't be picked up until the component remounts.
 */
export function useStartingDifficulty(
  patientId: string,
  gameId: GameId,
  refreshKey: number | string = 0,
): number {
  const [level, setLevel] = useState(DEFAULT_DIFFICULTY);

  useEffect(() => {
    let cancelled = false;
    getRecentSessions(patientId, gameId, WINDOW_SIZE)
      .then((rows) => {
        if (cancelled) return;
        setLevel(
          computeStartingDifficulty(
            rows.map((r) => ({ difficultyLevel: r.difficultyLevel, accuracyPct: r.accuracyPct })),
          ),
        );
      })
      .catch((error) => {
        if (__DEV__) console.warn('[difficulty] failed to load history, using default', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId, gameId, refreshKey]);

  return level;
}
