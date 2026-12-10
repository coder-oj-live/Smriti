/**
 * Shared contracts for the Phase 3 mini-games.
 *
 * Every game is built from "pick one" rounds and returns a single GameResult
 * that maps 1:1 onto a game_sessions row (see src/db/models/GameSession.ts).
 *
 * The no-red-state rule (CLAUDE.md) is enforced partly here: there is no
 * "wrong" / "error" / "fail" member anywhere in these types. A missed round is
 * `'guided'` — the correct answer is shown and spoken, then the game moves on.
 */

/** Stable identifiers — these match the seed data and game_sessions.game_type. */
export type GameId = 'who_is_this' | 'morning_path' | 'sound_match';

/** Why a round was not answered on the first try. Extends the seed's tags. */
export type ErrorTag = 'name_recall' | 'face_recall' | 'sequence' | 'voice_recall';

export interface GameChoice {
  id: string;
  /** Shown on the 88pt button and spoken when the button is focused. */
  label: string;
  /** Optional image (a family photo) shown inside the button. */
  imageUri?: string | null;
  isCorrect: boolean;
}

export interface GameRound {
  id: string;
  /** Reserved discriminant; only 'pick_one' exists in Phase 3. */
  kind: 'pick_one';
  /** Shown on screen. Paired with `speech`, which is read aloud. */
  prompt: string;
  /** Spoken on round entry and when the player taps "Say it again". */
  speech: string;
  /** Optional prompt image (e.g. the photo for "Who is this?"). */
  imageUri?: string | null;
  /**
   * Real audio clip to play as the prompt (Sound & Voice Match). Placeholder
   * for now: when absent, `speech` is narrated with TTS instead — the same
   * graceful-fallback approach used for placeholder photos in Phase 2.
   */
  audioUri?: string | null;
  /**
   * The gentle spoken + shown correction for a missed round.
   * Defaults to `This one is "<correct label>".`
   */
  guideText?: string;
  choices: GameChoice[];
  /** Recorded against the session if this round is answered after a guide. */
  errorTag: ErrorTag;
  /**
   * The family member this round is about, when there is one (who_is_this,
   * sound_match). morning_path rounds leave this unset — feeds the
   * per-person round_results row persistGameSession writes (Phase 6).
   */
  familyEntityId?: string;
}

/** Outcome of a single round. No failure variant by design. */
export type RoundOutcome = 'first_try' | 'guided';

export interface RoundLog {
  roundId: string;
  outcome: RoundOutcome;
  responseMs: number;
  /** Present iff outcome === 'guided'. */
  tag?: ErrorTag;
  /** Carried over from GameRound.familyEntityId, when the round had one. */
  familyEntityId?: string;
}

/**
 * What a game hands back when the session ends. Fields line up with
 * game_sessions columns; `rounds` is kept in memory for the summary screen.
 */
export interface GameResult {
  gameType: GameId;
  startedAt: Date;
  completedAt: Date;
  /** 0–100: share of rounds answered on the first try. */
  accuracyPct: number;
  avgResponseMs: number;
  /** JSON string array, e.g. '["name_recall","sequence"]'. */
  errorTags: string;
  /** Difficulty this session ran at. */
  difficultyLevel: number;
  /** Suggested level for next time. Persisted, never shown to the player. */
  nextDifficultyLevel: number;
  rounds: RoundLog[];
}

/** Props every game component receives from the [gameId] route. */
export interface GameComponentProps {
  rounds: GameRound[];
  difficultyLevel: number;
  startedAt: Date;
  onComplete: (result: GameResult) => void;
  onQuit: () => void;
}

/** A registry entry describing one game to the picker and the router. */
export interface GameDefinition {
  id: GameId;
  title: string;
  /** One short, warm line shown under the title on the picker card. */
  blurb: string;
}
