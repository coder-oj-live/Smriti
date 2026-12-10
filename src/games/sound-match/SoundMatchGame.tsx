import { useMemo } from 'react';

import { observeFamilyEntities } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import type FamilyEntity from '@/db/models/FamilyEntity';
import { GameBoard } from '@/design/game';
import type { GameComponentProps } from '@/engine';

import { GameUnavailable } from '../GameUnavailable';
import { buildSoundMatchRounds } from './rounds';

type Props = Omit<GameComponentProps, 'rounds'> & { patientId: string };

/** "Sound & Voice Match" — hear a clip, tap the matching photo. */
export function SoundMatchGame({ patientId, difficultyLevel, startedAt, onComplete, onQuit }: Props) {
  const entities = useObservable<FamilyEntity[]>(
    () => observeFamilyEntities(patientId),
    [patientId],
    [],
  );

  const rounds = useMemo(
    () => buildSoundMatchRounds(entities, difficultyLevel),
    [entities, difficultyLevel],
  );

  const usingPlaceholderAudio = rounds.some((r) => !r.audioUri);

  if (entities.length > 0 && rounds.length === 0) {
    return (
      <GameUnavailable
        message="Add a couple of family photos first, then this game will be ready."
        onDone={onQuit}
      />
    );
  }
  if (rounds.length === 0) return null;

  return (
    <GameBoard
      gameType="sound_match"
      rounds={rounds}
      difficultyLevel={difficultyLevel}
      startedAt={startedAt}
      onComplete={onComplete}
      onQuit={onQuit}
      repeatLabel="Play the voice again"
      choicesHaveImages
      promptSubtext={
        usingPlaceholderAudio ? 'Playing a stand-in voice for now' : undefined
      }
    />
  );
}
