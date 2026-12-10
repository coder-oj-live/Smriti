import { useMemo } from 'react';

import { GameBoard } from '@/design/game';
import type { GameComponentProps } from '@/engine';

import { buildMorningPathRounds } from './rounds';

type Props = Omit<GameComponentProps, 'rounds'>;

/** "Morning Path" — recall the order of a familiar morning routine. */
export function MorningPathGame({ difficultyLevel, startedAt, onComplete, onQuit }: Props) {
  const rounds = useMemo(
    () => buildMorningPathRounds(difficultyLevel),
    [difficultyLevel],
  );

  return (
    <GameBoard
      gameType="morning_path"
      rounds={rounds}
      difficultyLevel={difficultyLevel}
      startedAt={startedAt}
      onComplete={onComplete}
      onQuit={onQuit}
    />
  );
}
