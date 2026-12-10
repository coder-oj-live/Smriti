import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { playClip, stopClip } from '@/media';
import { guideCue, selectCue, speak, stopSpeaking, successCue } from '@/voice';

import { buildGameResult } from './scoring';
import type { GameComponentProps, GameId, RoundLog, RoundOutcome } from './types';

/** How long the correct answer stays revealed before the game moves on. */
const ADVANCE_DELAY = {
  first_try: 1200,
  guided: 2500, // "gently ... moves on" — no tap required (CLAUDE.md)
} as const satisfies Record<RoundOutcome, number>;

const PRAISE = ['Yes, that is right.', 'Well remembered.', 'That is the one.', 'Lovely.'];

export type GamePhase = 'prompt' | 'revealing' | 'complete';

/** Plain union (no dependency on the design layer's FeedbackTone). */
export type FeedbackKind = 'positive' | 'guide' | null;

export interface UseGame {
  round: GameComponentProps['rounds'][number];
  roundIndex: number;
  totalRounds: number;
  phase: GamePhase;
  /** The choice the player tapped this round (null until they do). */
  chosenId: string | null;
  /** Id of the correct choice — highlight it during 'revealing'. */
  correctId: string;
  lastOutcome: RoundOutcome | null;
  /** Feedback to display; text matches exactly what was spoken. */
  feedback: { kind: FeedbackKind; text: string };
  /** Tap a choice. Ignored unless phase === 'prompt'. */
  answer: (choiceId: string) => void;
  /** Re-speak the current prompt. */
  repeatPrompt: () => void;
  /** Leave the game now. */
  quit: () => void;
}

type Params = Pick<
  GameComponentProps,
  'rounds' | 'difficultyLevel' | 'startedAt' | 'onComplete' | 'onQuit'
> & { gameType: GameId };

/**
 * Owns the whole round loop for every game: prompt playback, the single answer
 * tap, the reveal, and the gentle auto-advance. Games never branch on
 * correctness in their own JSX — they render what this hook reports, and all
 * post-answer reaction flows through `feedback` + the shared GameFeedback.
 */
export function useGame({
  rounds,
  difficultyLevel,
  startedAt,
  onComplete,
  onQuit,
  gameType,
}: Params): UseGame {
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('prompt');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<RoundOutcome | null>(null);
  const [feedback, setFeedback] = useState<UseGame['feedback']>({ kind: null, text: '' });

  const logRef = useRef<RoundLog[]>([]);
  const roundStartRef = useRef<number>(Date.now());
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef(false);
  const spokenForRef = useRef<number>(-1);

  const round = rounds[roundIndex];
  const correctId = useMemo(
    () => round?.choices.find((c) => c.isCorrect)?.id ?? '',
    [round],
  );

  const clearTimer = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };

  /**
   * Speaks the round's prompt and, when it has a real recorded clip
   * (Sound & Voice Match with a non-placeholder audioUri), plays that clip
   * right after the speech finishes — sequenced, not overlapped, so the
   * spoken question and the person's actual voice don't talk over each
   * other. Rounds without a real clip (every who_is_this/morning_path round,
   * and any sound_match round still on the TTS placeholder) are unaffected.
   */
  const presentRound = (r: NonNullable<typeof round>) => {
    if (r.audioUri) {
      speak(r.speech, { onSettled: () => playClip(r.audioUri!) });
    } else {
      speak(r.speech);
    }
  };

  // Present each new prompt once as it appears, and reset the response timer.
  useEffect(() => {
    if (phase !== 'prompt' || !round) return;
    roundStartRef.current = Date.now();
    if (spokenForRef.current !== roundIndex) {
      spokenForRef.current = roundIndex;
      presentRound(round);
    }
    // presentRound is defined fresh each render but only closes over its
    // argument — safe to omit from deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, phase, round]);

  // Tidy up timers, speech, and any playing clip on unmount.
  useEffect(() => {
    return () => {
      clearTimer();
      stopSpeaking();
      stopClip();
    };
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase('complete');
    onComplete(
      buildGameResult({
        gameType,
        startedAt,
        completedAt: new Date(),
        difficultyLevel,
        rounds: logRef.current,
      }),
    );
  }, [gameType, startedAt, difficultyLevel, onComplete]);

  const advance = useCallback(() => {
    clearTimer();
    setFeedback({ kind: null, text: '' });
    if (roundIndex + 1 >= rounds.length) {
      finish();
      return;
    }
    setChosenId(null);
    setLastOutcome(null);
    setPhase('prompt');
    setRoundIndex((i) => i + 1);
  }, [roundIndex, rounds.length, finish]);

  const answer = useCallback(
    (choiceId: string) => {
      if (phase !== 'prompt' || !round) return;
      const choice = round.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      const responseMs = Date.now() - roundStartRef.current;
      const outcome: RoundOutcome = choice.isCorrect ? 'first_try' : 'guided';

      logRef.current.push({
        roundId: round.id,
        outcome,
        responseMs,
        tag: outcome === 'guided' ? round.errorTag : undefined,
        familyEntityId: round.familyEntityId,
      });

      setChosenId(choiceId);
      setLastOutcome(outcome);
      setPhase('revealing');
      selectCue();

      if (outcome === 'first_try') {
        const praise = PRAISE[roundIndex % PRAISE.length];
        successCue();
        speak(praise);
        setFeedback({ kind: 'positive', text: praise });
      } else {
        const correctLabel = round.choices.find((c) => c.isCorrect)?.label ?? '';
        const guide = round.guideText ?? `This one is ${correctLabel}.`;
        guideCue();
        speak(guide);
        setFeedback({ kind: 'guide', text: guide });
      }

      advanceTimer.current = setTimeout(advance, ADVANCE_DELAY[outcome]);
    },
    [phase, round, roundIndex, advance],
  );

  const repeatPrompt = useCallback(() => {
    if (round) presentRound(round);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const quit = useCallback(() => {
    clearTimer();
    stopSpeaking();
    stopClip();
    onQuit();
  }, [onQuit]);

  return {
    round,
    roundIndex,
    totalRounds: rounds.length,
    phase,
    chosenId,
    correctId,
    lastOutcome,
    feedback,
    answer,
    repeatPrompt,
    quit,
  };
}
