/**
 * Game metadata — the source of truth for the picker and the router. Kept free
 * of React/game-component imports so the picker screen stays light; the
 * id → component + round-builder wiring lives in src/games/registry.tsx.
 */

import type { GameDefinition, GameId } from './types';

export const GAMES: readonly GameDefinition[] = [
  {
    id: 'who_is_this',
    title: 'Who is this?',
    blurb: 'Look at a photo and choose their name.',
  },
  {
    id: 'morning_path',
    title: 'Morning Path',
    blurb: 'Put the morning back in order, one step at a time.',
  },
  {
    id: 'sound_match',
    title: 'Sound & Voice Match',
    blurb: 'Listen, then tap the person you hear.',
  },
];

const IDS = new Set<string>(GAMES.map((g) => g.id));

export function isGameId(value: string | undefined | null): value is GameId {
  return value != null && IDS.has(value);
}

export function getGame(id: GameId): GameDefinition {
  const found = GAMES.find((g) => g.id === id);
  if (!found) throw new Error(`[registry] unknown game id: ${id}`);
  return found;
}
