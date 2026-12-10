import type GameSession from '@/db/models/GameSession';
import { GAMES, isGameId, type ErrorTag, type GameId } from '@/engine';

import type { GameStat, SessionStats, Trend } from './types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function safeParseErrorTags(json: string): ErrorTag[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Recent-half vs older-half average accuracy, so one blip doesn't flip it. */
function trendFor(sessionsNewestFirst: GameSession[]): Trend {
  if (sessionsNewestFirst.length < 2) return 'steady';
  const mid = Math.ceil(sessionsNewestFirst.length / 2);
  const recent = sessionsNewestFirst.slice(0, mid);
  const older = sessionsNewestFirst.slice(mid);
  if (older.length === 0) return 'steady';

  const avg = (rows: GameSession[]) =>
    rows.reduce((sum, r) => sum + r.accuracyPct, 0) / rows.length;
  const delta = avg(recent) - avg(older);

  if (delta >= 10) return 'up';
  if (delta <= -10) return 'down';
  return 'steady';
}

function topTags(sessions: GameSession[], limit: number): ErrorTag[] {
  const counts = new Map<ErrorTag, number>();
  for (const session of sessions) {
    for (const tag of safeParseErrorTags(session.errorTags)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}

/**
 * Turn recent game_sessions rows (newest first) into the aggregated shape a
 * summary is built from. Pure — no DB, no network.
 */
export function buildStats(patientFirstName: string, sessions: GameSession[]): SessionStats {
  const byGameId = new Map<GameId, GameSession[]>();
  for (const session of sessions) {
    if (!isGameId(session.gameType)) continue; // ignore rows from a game since removed
    const list = byGameId.get(session.gameType) ?? [];
    list.push(session);
    byGameId.set(session.gameType, list);
  }

  const byGame: GameStat[] = GAMES.map((game) => byGameId.get(game.id) ?? [])
    .filter((rows) => rows.length > 0)
    .map((rows) => ({
      gameId: rows[0].gameType as GameId,
      plays: rows.length,
      avgAccuracyPct: Math.round(rows.reduce((s, r) => s + r.accuracyPct, 0) / rows.length),
      trend: trendFor(rows),
    }));

  const newest = sessions[0];
  const daysSinceLastPlay = newest
    ? Math.max(0, Math.floor((Date.now() - newest.startedAt.getTime()) / MS_PER_DAY))
    : null;

  return {
    patientFirstName,
    totalPlays: sessions.length,
    daysSinceLastPlay,
    byGame,
    topErrorTags: topTags(sessions, 3),
  };
}
