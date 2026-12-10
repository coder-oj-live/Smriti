import type { ComponentType } from 'react';

import type { GameId, GameResult } from '@/engine';

import { MorningPathGame } from './morning-path/MorningPathGame';
import { SoundMatchGame } from './sound-match/SoundMatchGame';
import { WhoIsThisGame } from './who-is-this/WhoIsThisGame';

/** Uniform props the [gameId] route passes to whichever game it renders. */
export type PlayProps = {
  patientId: string;
  /** BCP-47-mappable preferred_language from the patient profile (e.g. 'as'). */
  preferredLanguage: string;
  difficultyLevel: number;
  startedAt: Date;
  onComplete: (result: GameResult) => void;
  onQuit: () => void;
};

/**
 * id → playable component. Games with different internal prop needs are adapted
 * here so the route stays uniform.
 */
export const GAME_COMPONENTS: Record<GameId, ComponentType<PlayProps>> = {
  who_is_this: (p) => <WhoIsThisGame {...p} />,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  morning_path: ({ patientId, preferredLanguage, ...rest }) => <MorningPathGame {...rest} />,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  sound_match: ({ preferredLanguage, ...rest }) => <SoundMatchGame {...rest} />,
};
