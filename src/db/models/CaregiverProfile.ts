import { associations, Model } from '@nozbe/watermelondb';
import { field, relation, text } from '@nozbe/watermelondb/decorators';

import type PatientProfile from './PatientProfile';

/** A family member or carer who receives gentle check-in nudges. */
export default class CaregiverProfile extends Model {
  static table = 'caregiver_profiles';

  static associations = associations(
    ['patient_profiles', { type: 'belongs_to', key: 'patient_id' }],
  );

  @text('patient_id') patientId!: string;
  @text('full_name') fullName!: string;
  @text('phone') phone!: string;
  @text('relationship') relationship!: string;
  @text('notify_channel') notifyChannel!: string;
  /**
   * Phase 7: null = not shown on the elder Call tab; otherwise ascending
   * priority (lower = called first, front and center).
   */
  @field('call_order') callOrder?: number | null;

  @relation('patient_profiles', 'patient_id') patient!: PatientProfile;
}
