import { associations, Model } from '@nozbe/watermelondb';
import { date, relation, text } from '@nozbe/watermelondb/decorators';

import type FamilyEntity from './FamilyEntity';
import type GameSession from './GameSession';

/**
 * One round of who_is_this or sound_match, tied to the specific family member
 * it was about. Feeds the caregiver dashboard's per-person recall sparklines
 * (Phase 6) — game_sessions alone can't, since it has no per-round or
 * per-person detail, only session-level aggregates.
 *
 * morning_path never writes here — its rounds have no family-member subject.
 */
export default class RoundResult extends Model {
  static table = 'round_results';

  static associations = associations(
    ['game_sessions', { type: 'belongs_to', key: 'game_session_id' }],
    ['family_entities', { type: 'belongs_to', key: 'family_entity_id' }],
  );

  @text('game_session_id') gameSessionId!: string;
  @text('family_entity_id') familyEntityId!: string;
  /** 'first_try' | 'guided' — RoundOutcome, no "wrong" state (CLAUDE.md). */
  @text('outcome') outcome!: string;
  @text('error_tag') errorTag?: string | null;
  @date('responded_at') respondedAt!: Date;

  @relation('game_sessions', 'game_session_id') gameSession!: GameSession;
  @relation('family_entities', 'family_entity_id') familyEntity!: FamilyEntity;
}
