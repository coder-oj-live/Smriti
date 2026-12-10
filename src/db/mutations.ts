/** Writes that originate from caregiver UI rather than a game session. */

import { Q } from '@nozbe/watermelondb';

import { database } from './index';
import type CaregiverProfile from './models/CaregiverProfile';
import type DailyTask from './models/DailyTask';
import type FamilyEntity from './models/FamilyEntity';
import type GameSession from './models/GameSession';
import type Medication from './models/Medication';
import type PatientProfile from './models/PatientProfile';
import type RoundResult from './models/RoundResult';

export async function createFamilyEntity(params: {
  patientId: string;
  entityName: string;
  relationshipLabel: string;
  photoUri: string;
  audioNoteUri?: string | null;
}): Promise<FamilyEntity> {
  const entities = database.get<FamilyEntity>('family_entities');
  return database.write(async () =>
    entities.create((row) => {
      row.patientId = params.patientId;
      row.entityName = params.entityName;
      row.relationshipLabel = params.relationshipLabel;
      row.photoUri = params.photoUri;
      row.audioNoteUri = params.audioNoteUri ?? null;
      row.contextNote = null;
    }),
  );
}

export type ResetFamilyDataSummary = {
  familyEntities: number;
  gameSessions: number;
  roundResults: number;
};

/**
 * Wipes a patient's family_entities, game_sessions, and round_results —
 * local WatermelonDB only, nothing else. There is no Supabase (or any
 * network) code path anywhere in this app yet — every "Supabase" mention in
 * src/ is a doc comment about a sync layer that doesn't exist — so this
 * cannot touch a remote copy. patient_profiles / caregiver_profiles are left
 * alone; runFirstLaunchSeed only re-seeds when patient_profiles is empty
 * (src/seed/seedRunner.ts), so this will not cause the seed to reappear on
 * next launch.
 *
 * Dev-only by convention (see the caller in family-view.tsx), but nothing
 * here is itself gated by __DEV__ — this is a real, permanent local delete.
 */
export async function resetFamilyData(patientId: string): Promise<ResetFamilyDataSummary> {
  const familyEntities = database.get<FamilyEntity>('family_entities');
  const gameSessions = database.get<GameSession>('game_sessions');
  const roundResults = database.get<RoundResult>('round_results');

  const [entities, sessions] = await Promise.all([
    familyEntities.query(Q.where('patient_id', patientId)).fetch(),
    gameSessions.query(Q.where('patient_id', patientId)).fetch(),
  ]);
  const entityIds = entities.map((e) => e.id);
  const rounds = entityIds.length
    ? await roundResults.query(Q.where('family_entity_id', Q.oneOf(entityIds))).fetch()
    : [];

  await database.write(async () => {
    await Promise.all([
      ...rounds.map((r) => r.destroyPermanently()),
      ...sessions.map((s) => s.destroyPermanently()),
      ...entities.map((e) => e.destroyPermanently()),
    ]);
  });

  return {
    familyEntities: entities.length,
    gameSessions: sessions.length,
    roundResults: rounds.length,
  };
}

// --- Phase 7 ----------------------------------------------------------------

function isToday(date: Date, now: Date = new Date()): boolean {
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

/**
 * There was never a way to change patient_profiles.full_name after the
 * initial seed — resetFamilyData() deliberately leaves this table alone
 * (see its doc comment), so a stale seed name (or the wrong one entirely)
 * had no path to fix short of editing the DB directly. Settings' "Patient
 * profile" section is the first writer.
 */
export async function updatePatientName(patientId: string, fullName: string): Promise<void> {
  const patients = database.get<PatientProfile>('patient_profiles');
  const record = await patients.find(patientId);
  await database.write(async () => {
    await record.update((row) => {
      row.fullName = fullName;
    });
  });
}

/** Part I: caregiver Overview's patient header. */
export async function updatePatientPhoto(patientId: string, photoUri: string | null): Promise<void> {
  const patients = database.get<PatientProfile>('patient_profiles');
  const record = await patients.find(patientId);
  await database.write(async () => {
    await record.update((row) => {
      row.photoUri = photoUri;
    });
  });
}

/**
 * Part C follow-up: caregiver_profiles had no creation path at all before
 * this — not from seed data, not from any UI. Settings' "Add contact" form
 * is the first writer. New contacts start off the elder Call tab
 * (call_order null); the caregiver turns that on explicitly via the
 * existing toggle. notify_channel is forward-looking (nothing reads it
 * yet, same status as the Supabase sync layer) — defaulted to 'app'.
 */
export async function createCaregiver(params: {
  patientId: string;
  fullName: string;
  phone: string;
  relationship: string;
}): Promise<CaregiverProfile> {
  const caregivers = database.get<CaregiverProfile>('caregiver_profiles');
  return database.write(async () =>
    caregivers.create((row) => {
      row.patientId = params.patientId;
      row.fullName = params.fullName;
      row.phone = params.phone;
      row.relationship = params.relationship;
      row.notifyChannel = 'app';
      row.callOrder = null;
    }),
  );
}

export async function deleteCaregiver(id: string): Promise<void> {
  const caregivers = database.get<CaregiverProfile>('caregiver_profiles');
  const record = await caregivers.find(id);
  await database.write(async () => record.destroyPermanently());
}

/** Part H: the language TTS/STT resolve against (see src/voice/locales.ts). */
export async function updatePatientLanguage(patientId: string, language: string): Promise<void> {
  const patients = database.get<PatientProfile>('patient_profiles');
  const record = await patients.find(patientId);
  await database.write(async () => {
    await record.update((row) => {
      row.preferredLanguage = language;
    });
  });
}

/** Part C: null hides the contact from the elder Call tab; a number sets its priority. */
export async function updateCaregiverCallOrder(
  caregiverId: string,
  order: number | null,
): Promise<void> {
  const caregivers = database.get<CaregiverProfile>('caregiver_profiles');
  const record = await caregivers.find(caregiverId);
  await database.write(async () => {
    await record.update((row) => {
      row.callOrder = order;
    });
  });
}

// --- Medications (Part D) ---------------------------------------------------

export async function createMedication(params: {
  patientId: string;
  name: string;
  dosageNote: string;
  timeOfDay: string;
}): Promise<Medication> {
  const meds = database.get<Medication>('medications');
  return database.write(async () =>
    meds.create((row) => {
      row.patientId = params.patientId;
      row.name = params.name;
      row.dosageNote = params.dosageNote;
      row.timeOfDay = params.timeOfDay;
      row.active = true;
      row.lastTakenAt = null;
    }),
  );
}

export async function updateMedication(
  id: string,
  params: Partial<{ name: string; dosageNote: string; timeOfDay: string; active: boolean }>,
): Promise<void> {
  const meds = database.get<Medication>('medications');
  const record = await meds.find(id);
  await database.write(async () => {
    await record.update((row) => {
      if (params.name !== undefined) row.name = params.name;
      if (params.dosageNote !== undefined) row.dosageNote = params.dosageNote;
      if (params.timeOfDay !== undefined) row.timeOfDay = params.timeOfDay;
      if (params.active !== undefined) row.active = params.active;
    });
  });
}

/** The elder tapped "Taken" — a gentle local marker, not a compliance log. */
export async function markMedicationTaken(id: string): Promise<void> {
  const meds = database.get<Medication>('medications');
  const record = await meds.find(id);
  await database.write(async () => {
    await record.update((row) => {
      row.lastTakenAt = new Date();
    });
  });
}

export async function deleteMedication(id: string): Promise<void> {
  const meds = database.get<Medication>('medications');
  const record = await meds.find(id);
  await database.write(async () => record.destroyPermanently());
}

// --- Daily tasks (Part E) ----------------------------------------------------

export async function createDailyTask(params: {
  patientId: string;
  label: string;
  timeOfDay?: string | null;
}): Promise<DailyTask> {
  const tasks = database.get<DailyTask>('daily_tasks');
  return database.write(async () =>
    tasks.create((row) => {
      row.patientId = params.patientId;
      row.label = params.label;
      row.timeOfDay = params.timeOfDay ?? null;
      row.active = true;
      row.createdAt = new Date();
      row.lastCompletedAt = null;
    }),
  );
}

export async function updateDailyTask(
  id: string,
  params: Partial<{ label: string; timeOfDay: string | null; active: boolean }>,
): Promise<void> {
  const tasks = database.get<DailyTask>('daily_tasks');
  const record = await tasks.find(id);
  await database.write(async () => {
    await record.update((row) => {
      if (params.label !== undefined) row.label = params.label;
      if (params.timeOfDay !== undefined) row.timeOfDay = params.timeOfDay;
      if (params.active !== undefined) row.active = params.active;
    });
  });
}

/** Tap-to-toggle for the elder checklist: done-today <-> not-done-today. */
export async function toggleDailyTaskCompletion(id: string): Promise<void> {
  const tasks = database.get<DailyTask>('daily_tasks');
  const record = await tasks.find(id);
  const doneToday = record.lastCompletedAt ? isToday(record.lastCompletedAt) : false;
  await database.write(async () => {
    await record.update((row) => {
      row.lastCompletedAt = doneToday ? null : new Date();
    });
  });
}

export async function deleteDailyTask(id: string): Promise<void> {
  const tasks = database.get<DailyTask>('daily_tasks');
  const record = await tasks.find(id);
  await database.write(async () => record.destroyPermanently());
}
