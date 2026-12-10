import { associations, Model } from '@nozbe/watermelondb';
import { date, field, relation, text } from '@nozbe/watermelondb/decorators';

import type PatientProfile from './PatientProfile';

/**
 * One scheduled medication reminder. One row per time of day — a
 * twice-daily medicine is two rows sharing the same `name`. A gentle
 * reminder, never a compliance record (CLAUDE.md framing guardrail):
 * `lastTakenAt` only drives "did I already show this today," it is not
 * surfaced to the caregiver as adherence tracking.
 */
export default class Medication extends Model {
  static table = 'medications';

  static associations = associations(
    ['patient_profiles', { type: 'belongs_to', key: 'patient_id' }],
  );

  @text('patient_id') patientId!: string;
  @text('name') name!: string;
  /** Plain language, e.g. "1 tablet". */
  @text('dosage_note') dosageNote!: string;
  /** "HH:MM", 24h. */
  @text('time_of_day') timeOfDay!: string;
  @field('active') active!: boolean;
  @date('last_taken_at') lastTakenAt?: Date | null;

  @relation('patient_profiles', 'patient_id') patient!: PatientProfile;
}
