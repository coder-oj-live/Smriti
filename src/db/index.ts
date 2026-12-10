/**
 * Local persistence layer (WatermelonDB) and, later, the Supabase sync adapter.
 *
 * Phase 1: schema.ts defines the WatermelonDB schema
 * (patient_profiles, caregiver_profiles, family_entities, game_sessions).
 * Phase 6: + round_results, with a matching entry in migrations.ts.
 * supabase/migrations must mirror it exactly.
 *
 * NOTE (native setup still required): WatermelonDB does not run in Expo Go.
 * Before this module can load on device, we need a development build with the
 * SQLite adapter wired up — either the `@morrowdigital/watermelondb-expo-plugin`
 * config plugin (JSI adapter, `jsi: true` below) or WatermelonDB's expo-sqlite
 * driver. That choice is part of the dependency diff shared for approval; this
 * file assumes the JSI adapter, which is the recommended path.
 */

import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import migrations from './migrations';
import {
  CaregiverProfile,
  DailyTask,
  FamilyEntity,
  GameSession,
  Medication,
  PatientProfile,
  RoundResult,
} from './models';
import schema from './schema';

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  jsi: true,
  onSetUpError: (error) => {
    console.error('[db] WatermelonDB failed to set up', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [
    PatientProfile,
    CaregiverProfile,
    FamilyEntity,
    GameSession,
    RoundResult,
    Medication,
    DailyTask,
  ],
});

export { default as schema } from './schema';
export * from './models';
