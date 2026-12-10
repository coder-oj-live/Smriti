import { associations, Model } from '@nozbe/watermelondb';
import { children, date, text } from '@nozbe/watermelondb/decorators';

import type CaregiverProfile from './CaregiverProfile';
import type DailyTask from './DailyTask';
import type FamilyEntity from './FamilyEntity';
import type GameSession from './GameSession';
import type Medication from './Medication';

/** The person playing the recall games. One per device in the common case. */
export default class PatientProfile extends Model {
  static table = 'patient_profiles';

  static associations = associations(
    ['caregiver_profiles', { type: 'has_many', foreignKey: 'patient_id' }],
    ['family_entities', { type: 'has_many', foreignKey: 'patient_id' }],
    ['game_sessions', { type: 'has_many', foreignKey: 'patient_id' }],
    ['medications', { type: 'has_many', foreignKey: 'patient_id' }],
    ['daily_tasks', { type: 'has_many', foreignKey: 'patient_id' }],
  );

  @text('full_name') fullName!: string;
  @text('district') district!: string;
  @text('preferred_language') preferredLanguage!: string;
  @date('synced_at') syncedAt?: Date | null;
  /** Phase 7: shown on the caregiver Overview header. */
  @text('photo_uri') photoUri?: string | null;

  @children('caregiver_profiles') caregivers!: CaregiverProfile[];
  @children('family_entities') familyEntities!: FamilyEntity[];
  @children('game_sessions') gameSessions!: GameSession[];
  @children('medications') medications!: Medication[];
  @children('daily_tasks') dailyTasks!: DailyTask[];
}
