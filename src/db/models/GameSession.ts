import { associations, Model } from '@nozbe/watermelondb';
import { date, field, relation, text } from '@nozbe/watermelondb/decorators';

import type PatientProfile from './PatientProfile';

/**
 * One completed (or in-progress) round of a recall game. Stores engagement and
 * recall-pattern signals only — never a pass/fail or clinical judgement.
 * `errorTags` is a JSON string array, e.g. '["name_recall","sequence"]'.
 */
export default class GameSession extends Model {
  static table = 'game_sessions';

  static associations = associations(
    ['patient_profiles', { type: 'belongs_to', key: 'patient_id' }],
  );

  @text('patient_id') patientId!: string;
  @text('game_type') gameType!: string;
  @date('started_at') startedAt!: Date;
  @date('completed_at') completedAt?: Date | null;
  @field('accuracy_pct') accuracyPct!: number;
  @field('avg_response_ms') avgResponseMs!: number;
  @text('error_tags') errorTags!: string;
  @field('difficulty_level') difficultyLevel!: number;
  @field('synced') synced!: boolean;

  @relation('patient_profiles', 'patient_id') patient!: PatientProfile;
}
