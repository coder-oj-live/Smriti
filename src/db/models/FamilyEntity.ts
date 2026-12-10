import { associations, Model } from '@nozbe/watermelondb';
import { relation, text } from '@nozbe/watermelondb/decorators';

import type PatientProfile from './PatientProfile';

/**
 * A person (or place) the patient recalls in games — name, relationship,
 * a photo, and optional voice/context notes to build a gentle prompt around.
 */
export default class FamilyEntity extends Model {
  static table = 'family_entities';

  static associations = associations(
    ['patient_profiles', { type: 'belongs_to', key: 'patient_id' }],
  );

  @text('patient_id') patientId!: string;
  @text('entity_name') entityName!: string;
  @text('relationship_label') relationshipLabel!: string;
  @text('photo_uri') photoUri!: string;
  @text('audio_note_uri') audioNoteUri?: string | null;
  @text('context_note') contextNote?: string | null;

  @relation('patient_profiles', 'patient_id') patient!: PatientProfile;
}
