/**
 * First-launch seed. Runs once from src/app/_layout.tsx: if the local
 * patient_profiles table is empty, insert the demo patient, their family
 * entities, and a few past game sessions from seedData.ts.
 *
 * Idempotent — a non-empty patient_profiles table short-circuits it.
 */

import { database } from '@/db';
import type CaregiverProfile from '@/db/models/CaregiverProfile';
import type FamilyEntity from '@/db/models/FamilyEntity';
import type GameSession from '@/db/models/GameSession';
import type PatientProfile from '@/db/models/PatientProfile';

import { seedFamilyEntities, seedGameSessions, seedPatient } from './seedData';

/** Seed asset paths that are referenced but not yet bundled (see assets/seed/README.md). */
export const MISSING_SEED_ASSETS: string[] = [
  ...seedFamilyEntities.map((entity) => entity.photo_uri),
  ...seedFamilyEntities
    .map((entity) => entity.audio_note_uri)
    .filter((uri): uri is string => Boolean(uri)),
];

let hasRun = false;

export async function runFirstLaunchSeed(): Promise<void> {
  if (hasRun) return;
  hasRun = true;

  const patients = database.get<PatientProfile>('patient_profiles');
  const existing = await patients.query().fetchCount();
  if (existing > 0) return;

  console.warn(
    '[seed] Seeding local DB with demo data. These asset paths are placeholders ' +
      'and not yet bundled — FamilyPhoto will show an initials fallback:',
    MISSING_SEED_ASSETS,
  );

  const familyEntities = database.get<FamilyEntity>('family_entities');
  const gameSessions = database.get<GameSession>('game_sessions');
  // Kept for parity with the schema; no caregiver rows in the seed set yet.
  void database.get<CaregiverProfile>('caregiver_profiles');

  await database.write(async () => {
    const patient = await patients.create((record) => {
      record.fullName = seedPatient.full_name;
      record.district = seedPatient.district;
      record.preferredLanguage = seedPatient.preferred_language;
    });

    for (const entity of seedFamilyEntities) {
      await familyEntities.create((record) => {
        record.patientId = patient.id;
        record.entityName = entity.entity_name;
        record.relationshipLabel = entity.relationship_label;
        record.photoUri = entity.photo_uri;
        record.audioNoteUri = entity.audio_note_uri ?? null;
        record.contextNote = entity.context_note ?? null;
      });
    }

    const now = Date.now();
    for (const session of seedGameSessions) {
      await gameSessions.create((record) => {
        record.patientId = patient.id;
        record.gameType = session.game_type;
        record.startedAt = new Date(now);
        record.completedAt = new Date(now);
        record.accuracyPct = session.accuracy_pct;
        record.avgResponseMs = session.avg_response_ms;
        record.errorTags = session.error_tags;
        record.difficultyLevel = session.difficulty_level;
        record.synced = false;
      });
    }
  });
}
