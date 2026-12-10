import { useMemo } from 'react';

import { observeFamilyEntities } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import type FamilyEntity from '@/db/models/FamilyEntity';
import { GameBoard } from '@/design/game';
import type { GameComponentProps } from '@/engine';
import { applyDevLocaleOverride, toLanguageDisplayName, toSpeechLocale } from '@/voice';

import { GameUnavailable } from '../GameUnavailable';
import { buildWhoIsThisRounds } from './rounds';

type Props = Omit<GameComponentProps, 'rounds'> & {
  patientId: string;
  preferredLanguage: string;
};

/** "Who is this?" — recognise a face, choose the name (by tap or by voice). */
export function WhoIsThisGame({
  patientId,
  preferredLanguage,
  difficultyLevel,
  startedAt,
  onComplete,
  onQuit,
}: Props) {
  const entities = useObservable<FamilyEntity[]>(
    () => observeFamilyEntities(patientId),
    [patientId],
    [],
  );

  const rounds = useMemo(
    () => buildWhoIsThisRounds(entities, difficultyLevel),
    [entities, difficultyLevel],
  );

  if (entities.length > 0 && rounds.length === 0) {
    return (
      <GameUnavailable
        message="Add a couple of family photos first, then this game will be ready."
        onDone={onQuit}
      />
    );
  }
  if (rounds.length === 0) return null; // still loading the family list

  // applyDevLocaleOverride is a no-op unless a developer has temporarily set
  // FORCE_LOCALE in src/voice/devOverrides.ts to test the mechanism itself
  // against a locale this device actually has installed.
  const voiceLocale = applyDevLocaleOverride(toSpeechLocale(preferredLanguage));

  return (
    <GameBoard
      gameType="who_is_this"
      rounds={rounds}
      difficultyLevel={difficultyLevel}
      startedAt={startedAt}
      onComplete={onComplete}
      onQuit={onQuit}
      showPromptImage
      voiceInput
      voiceLocale={voiceLocale}
      voiceLanguageName={toLanguageDisplayName(preferredLanguage)}
    />
  );
}
