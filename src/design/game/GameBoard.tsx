import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { matchSpokenAnswer, useGame } from '@/engine';
import type { GameComponentProps, GameId } from '@/engine';
import { useSpeechToText } from '@/voice';

import { touchTarget } from '../tokens';
import { GameChoiceButton, type ChoiceHighlight } from './GameChoiceButton';
import { GameFeedback, type FeedbackTone } from './GameFeedback';
import { GamePrompt } from './GamePrompt';
import { GameShell } from './GameShell';
import { MicButton } from './MicButton';

type Props = GameComponentProps & {
  gameType: GameId;
  /** Wording for the repeat button: audio-led games say "Play again". */
  repeatLabel?: string;
  /** Small honest note under every prompt (e.g. placeholder-media disclosure). */
  promptSubtext?: string;
  /** Show the prompt image slot (with initials fallback) even when uri is null. */
  showPromptImage?: boolean;
  /** Show a photo inside each choice button. */
  choicesHaveImages?: boolean;
  /**
   * Offer a mic alongside the tap choices — the player can say the answer
   * instead of tapping it. Feeds the exact same useGame().answer() taps use,
   * so the no-red-state pipeline never has a second implementation. Off by
   * default; only Who Is This turns it on for Phase 5.
   */
  voiceInput?: boolean;
  /** BCP-47 locale for voice input, e.g. 'as-IN'. Defaults to 'en-IN'. */
  voiceLocale?: string;
  /** Human-readable name for voiceLocale, used in the "not available" message. */
  voiceLanguageName?: string;
};

/**
 * Binds useGame to the shared UI. Every game renders through this, so the
 * prompt/answer/reveal/feedback flow — and the no-red rule inside it — lives in
 * exactly one place. Games differ only in how their rounds are built.
 */
export function GameBoard({
  rounds,
  difficultyLevel,
  startedAt,
  onComplete,
  onQuit,
  gameType,
  repeatLabel,
  promptSubtext,
  showPromptImage = false,
  choicesHaveImages = false,
  voiceInput = false,
  voiceLocale = 'en-IN',
  voiceLanguageName,
}: Props) {
  const g = useGame({ rounds, difficultyLevel, startedAt, onComplete, onQuit, gameType });

  // Voice answers feed the identical g.answer() path taps use — a misheard or
  // unmatched result never guesses, it just reports "not understood" (see
  // matchSpokenAnswer.ts and CLAUDE.md's no-red-state rule).
  const handleTranscript = useCallback(
    (transcript: string): boolean => {
      if (g.phase !== 'prompt' || !g.round) return true; // stray result, ignore quietly
      const matchedId = matchSpokenAnswer(transcript, g.round.choices);
      if (!matchedId) return false;
      g.answer(matchedId);
      return true;
    },
    [g],
  );
  const stt = useSpeechToText(voiceLocale, handleTranscript);

  // A tap answer (or the round otherwise moving on) should cut off a
  // still-listening mic rather than let a late result try to answer a round
  // that's already been decided.
  useEffect(() => {
    if (g.phase !== 'prompt') stt.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.phase]);

  if (!g.round) return null; // empty rounds, or already handed back a result

  const correctLabel = g.round.choices.find((c) => c.isCorrect)?.label ?? '';

  return (
    <GameShell
      roundIndex={g.roundIndex}
      totalRounds={g.totalRounds}
      onQuit={g.quit}
      feedback={
        <GameFeedback
          tone={(g.feedback.kind as FeedbackTone | null) ?? null}
          text={g.feedback.text}
        />
      }
    >
      <GamePrompt
        text={g.round.prompt}
        imageUri={showPromptImage ? (g.round.imageUri ?? null) : undefined}
        imageName={correctLabel}
        onRepeat={g.repeatPrompt}
        repeatLabel={repeatLabel}
        subtext={promptSubtext}
      />

      <View style={styles.choices}>
        {g.round.choices.map((choice) => {
          let highlight: ChoiceHighlight = 'none';
          if (g.phase === 'revealing') {
            if (choice.id === g.correctId) highlight = 'correct';
            else if (choice.id === g.chosenId) highlight = 'chosen';
          }
          return (
            <GameChoiceButton
              key={choice.id}
              label={choice.label}
              imageUri={choicesHaveImages ? (choice.imageUri ?? null) : undefined}
              disabled={g.phase !== 'prompt'}
              highlight={highlight}
              onPress={() => g.answer(choice.id)}
            />
          );
        })}
      </View>

      {voiceInput && (
        <MicButton
          state={stt.state}
          disabled={g.phase !== 'prompt'}
          onPress={stt.start}
          languageName={voiceLanguageName}
        />
      )}
    </GameShell>
  );
}

const styles = StyleSheet.create({
  choices: {
    gap: touchTarget.spacing,
  },
});
