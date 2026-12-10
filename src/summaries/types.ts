import type { ErrorTag, GameId } from '@/engine';

export type Trend = 'up' | 'steady' | 'down';

export interface GameStat {
  gameId: GameId;
  plays: number;
  avgAccuracyPct: number;
  trend: Trend;
}

/**
 * Aggregated, non-identifying-beyond-first-name view of recent activity.
 * This is the only thing that ever leaves the device for a summary — never
 * raw per-round transcripts.
 */
export interface SessionStats {
  patientFirstName: string;
  totalPlays: number;
  daysSinceLastPlay: number | null;
  byGame: GameStat[];
  /** Most frequent error tags across recent sessions, most common first. */
  topErrorTags: ErrorTag[];
}

export type SummarySource = 'gemini' | 'groq' | 'local';

export interface CaregiverSummary {
  text: string;
  source: SummarySource;
  generatedAt: Date;
}
