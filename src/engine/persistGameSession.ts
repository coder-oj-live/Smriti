/**
 * Writes a finished GameResult to the local game_sessions table, plus one
 * round_results row per round that had a family-member subject (who_is_this,
 * sound_match) — feeds the caregiver dashboard's per-person recall
 * sparklines. morning_path rounds carry no familyEntityId, so they write
 * nothing here. The Supabase sync layer picks up rows where `synced` is
 * false.
 */

import { database } from '@/db';
import type GameSession from '@/db/models/GameSession';
import type RoundResult from '@/db/models/RoundResult';

import type { GameResult } from './types';

export async function persistGameSession(
  result: GameResult,
  patientId: string,
): Promise<void> {
  const sessions = database.get<GameSession>('game_sessions');
  const rounds = database.get<RoundResult>('round_results');

  await database.write(async () => {
    const session = await sessions.create((row) => {
      row.patientId = patientId;
      row.gameType = result.gameType;
      row.startedAt = result.startedAt;
      row.completedAt = result.completedAt;
      row.accuracyPct = result.accuracyPct;
      row.avgResponseMs = result.avgResponseMs;
      row.errorTags = result.errorTags;
      row.difficultyLevel = result.difficultyLevel;
      row.synced = false;
    });

    // Approximate each round's wall-clock time as the session start plus the
    // running sum of response times — RoundLog only has a duration, not an
    // absolute timestamp, but this keeps rounds within one session distinctly
    // ordered rather than all tying at the session's completion time.
    let elapsedMs = 0;
    for (const roundLog of result.rounds) {
      elapsedMs += roundLog.responseMs;
      if (!roundLog.familyEntityId) continue; // morning_path, or no subject
      await rounds.create((row) => {
        row.gameSessionId = session.id;
        row.familyEntityId = roundLog.familyEntityId!;
        row.outcome = roundLog.outcome;
        row.errorTag = roundLog.tag ?? null;
        row.respondedAt = new Date(result.startedAt.getTime() + elapsedMs);
      });
    }
  });
}
