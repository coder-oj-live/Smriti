import { associations, Model } from '@nozbe/watermelondb';
import { date, field, relation, text } from '@nozbe/watermelondb/decorators';

import type PatientProfile from './PatientProfile';

/**
 * One short daily checklist item ("Drink water", "Short walk in the
 * garden") — deliberately minimal: no due dates, priorities, or categories.
 * `lastCompletedAt` drives the elder checklist's checkmark-vs-circle state
 * for today only, not a history log.
 */
export default class DailyTask extends Model {
  static table = 'daily_tasks';

  static associations = associations(
    ['patient_profiles', { type: 'belongs_to', key: 'patient_id' }],
  );

  @text('patient_id') patientId!: string;
  @text('label') label!: string;
  /** "HH:MM", 24h. Optional — a task doesn't need a specific time. */
  @text('time_of_day') timeOfDay?: string | null;
  @field('active') active!: boolean;
  @date('created_at') createdAt!: Date;
  @date('last_completed_at') lastCompletedAt?: Date | null;

  @relation('patient_profiles', 'patient_id') patient!: PatientProfile;
}
