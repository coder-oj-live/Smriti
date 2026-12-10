/**
 * Small query helpers shared by the game screens.
 *
 * Single-patient-per-device is the common case (see PatientProfile), so
 * "the active patient" is simply the first row in patient_profiles.
 */

import { Q } from '@nozbe/watermelondb';

import { database } from './index';
import type CaregiverProfile from './models/CaregiverProfile';
import type DailyTask from './models/DailyTask';
import type FamilyEntity from './models/FamilyEntity';
import type GameSession from './models/GameSession';
import type Medication from './models/Medication';
import type PatientProfile from './models/PatientProfile';
import type RoundResult from './models/RoundResult';

/** Minimal structural view of an RxJS subscription — avoids importing rxjs. */
export type Sub = { unsubscribe: () => void };
export type Obs<T> = {
  subscribe: (o: { next: (v: T) => void; error?: (e: unknown) => void }) => Sub;
};

const patients = () => database.get<PatientProfile>('patient_profiles');
const familyEntities = () => database.get<FamilyEntity>('family_entities');
const gameSessions = () => database.get<GameSession>('game_sessions');
const roundResults = () => database.get<RoundResult>('round_results');
const caregiverProfiles = () => database.get<CaregiverProfile>('caregiver_profiles');
const medications = () => database.get<Medication>('medications');
const dailyTasks = () => database.get<DailyTask>('daily_tasks');

/** Resolve the active patient once. Returns null before the seed has run. */
export async function getActivePatient(): Promise<PatientProfile | null> {
  const rows = await patients().query(Q.sortBy('full_name'), Q.take(1)).fetch();
  return rows[0] ?? null;
}

/**
 * Observe the active patient — single-patient-per-device (see file header),
 * so this is always a 0- or 1-row query. Backs usePatient(); lets edits from
 * the Settings tab (name, photo) show up everywhere else without a restart,
 * the same way every other observeX in this file already works.
 */
export function observeActivePatient(): Obs<PatientProfile[]> {
  return patients()
    .query(Q.sortBy('full_name'), Q.take(1))
    .observe() as unknown as Obs<PatientProfile[]>;
}

/** Observe a patient's family entities, ordered by name. */
export function observeFamilyEntities(patientId: string): Obs<FamilyEntity[]> {
  return familyEntities()
    .query(Q.where('patient_id', patientId), Q.sortBy('entity_name'))
    .observe() as unknown as Obs<FamilyEntity[]>;
}

/**
 * A patient's most recent sessions of one game type, newest first. Feeds the
 * adaptive difficulty engine (src/engine/difficulty.ts).
 */
export async function getRecentSessions(
  patientId: string,
  gameType: string,
  limit: number,
): Promise<GameSession[]> {
  return gameSessions()
    .query(
      Q.where('patient_id', patientId),
      Q.where('game_type', gameType),
      Q.sortBy('started_at', Q.desc),
      Q.take(limit),
    )
    .fetch();
}

/**
 * A patient's most recent sessions across every game, newest first. Feeds the
 * caregiver summary (src/summaries).
 */
export async function getRecentSessionsForPatient(
  patientId: string,
  limit: number,
): Promise<GameSession[]> {
  return gameSessions()
    .query(Q.where('patient_id', patientId), Q.sortBy('started_at', Q.desc), Q.take(limit))
    .fetch();
}

/**
 * One family member's most recent round results, oldest first (natural
 * reading order for a sparkline). Feeds the caregiver dashboard (Phase 6).
 */
export async function getRoundResultsForEntity(
  familyEntityId: string,
  limit: number,
): Promise<RoundResult[]> {
  const rows = await roundResults()
    .query(
      Q.where('family_entity_id', familyEntityId),
      Q.sortBy('responded_at', Q.desc),
      Q.take(limit),
    )
    .fetch();
  return rows.reverse();
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * All of one family member's round results from the last `days` days —
 * unbounded count (not a fixed number of points), for an accurate "N of M
 * remembered this week" stat rather than the sparkline's fixed-length trend.
 */
export async function getRoundResultsForEntitySinceDays(
  familyEntityId: string,
  days: number,
): Promise<RoundResult[]> {
  const since = Date.now() - days * MS_PER_DAY;
  return roundResults()
    .query(Q.where('family_entity_id', familyEntityId), Q.where('responded_at', Q.gte(since)))
    .fetch();
}

/** How many sessions (any game) a patient has played in the last `days` days. */
export async function getSessionCountSinceDays(patientId: string, days: number): Promise<number> {
  const since = Date.now() - days * MS_PER_DAY;
  return gameSessions()
    .query(Q.where('patient_id', patientId), Q.where('started_at', Q.gte(since)))
    .fetchCount();
}

// --- Phase 7 ----------------------------------------------------------------

/**
 * Distinct "YYYY-MM-DD" day-keys (device-local) with at least one *completed*
 * session in the last `days` days. Feeds src/engine/streak.ts on the elder
 * Home screen.
 */
export async function getSessionDatesForStreak(
  patientId: string,
  days: number,
): Promise<string[]> {
  const since = Date.now() - days * MS_PER_DAY;
  const rows = await gameSessions()
    .query(
      Q.where('patient_id', patientId),
      Q.where('completed_at', Q.notEq(null)),
      Q.where('completed_at', Q.gte(since)),
    )
    .fetch();
  const keys = new Set<string>();
  for (const row of rows) {
    if (row.completedAt) keys.add(toDayKeyLocal(row.completedAt));
  }
  return [...keys];
}

/** Today's completed sessions — feeds the elder Home "played today" card. */
export async function getTodaysCompletedSessions(patientId: string): Promise<GameSession[]> {
  const startOfToday = startOfTodayMs();
  return gameSessions()
    .query(
      Q.where('patient_id', patientId),
      Q.where('completed_at', Q.notEq(null)),
      Q.where('completed_at', Q.gte(startOfToday)),
    )
    .fetch();
}

/**
 * Names of family members correctly recalled (first try) in today's
 * sessions — the plain-language line on the "played today" card.
 */
export async function getTodaysCorrectlyRecalledNames(patientId: string): Promise<string[]> {
  const sessions = await getTodaysCompletedSessions(patientId);
  if (sessions.length === 0) return [];

  const sessionIds = sessions.map((s) => s.id);
  const rows = await roundResults()
    .query(
      Q.where('game_session_id', Q.oneOf(sessionIds)),
      Q.where('outcome', 'first_try'),
    )
    .fetch();
  const entityIds = new Set(rows.map((r) => r.familyEntityId));
  if (entityIds.size === 0) return [];

  // Fetch by patient (a normal, unambiguously-supported column) and filter in
  // JS rather than querying WatermelonDB's `id` primary key directly — the
  // family-entity count per patient is always small, so this stays cheap.
  const entities = await familyEntities().query(Q.where('patient_id', patientId)).fetch();
  return entities.filter((e) => entityIds.has(e.id)).map((e) => e.entityName);
}

/**
 * Most recent round_results.responded_at per family member (null if never
 * appeared in a round) — feeds the caregiver Overview's "gentle check-in"
 * banner (Part B: 3+ days with no appearance).
 */
export async function getLastAppearanceByEntity(
  patientId: string,
): Promise<Record<string, Date | null>> {
  const entities = await familyEntities().query(Q.where('patient_id', patientId)).fetch();
  const result: Record<string, Date | null> = {};
  for (const entity of entities) result[entity.id] = null;
  if (entities.length === 0) return result;

  const entityIds = entities.map((e) => e.id);
  const rows = await roundResults()
    .query(Q.where('family_entity_id', Q.oneOf(entityIds)), Q.sortBy('responded_at', Q.desc))
    .fetch();
  for (const row of rows) {
    if (result[row.familyEntityId] === null) result[row.familyEntityId] = row.respondedAt;
  }
  return result;
}

/** Every caregiver for a patient, for the Settings tab's ordering UI. */
export function observeAllCaregivers(patientId: string): Obs<CaregiverProfile[]> {
  return caregiverProfiles()
    .query(Q.where('patient_id', patientId), Q.sortBy('full_name'))
    .observe() as unknown as Obs<CaregiverProfile[]>;
}

/**
 * Caregivers with call_order set, ascending (lowest = called first) — the
 * elder Call tab.
 */
export function observeCallContacts(patientId: string): Obs<CaregiverProfile[]> {
  return caregiverProfiles()
    .query(
      Q.where('patient_id', patientId),
      Q.where('call_order', Q.notEq(null)),
      Q.sortBy('call_order', Q.asc),
    )
    .observe() as unknown as Obs<CaregiverProfile[]>;
}

/** Active medications for a patient, ordered by time of day. Elder Home + Care tab. */
export function observeActiveMedications(patientId: string): Obs<Medication[]> {
  return medications()
    .query(Q.where('patient_id', patientId), Q.where('active', true), Q.sortBy('time_of_day', Q.asc))
    .observe() as unknown as Obs<Medication[]>;
}

/** All medications (active + inactive) for the Care tab's management list. */
export function observeAllMedications(patientId: string): Obs<Medication[]> {
  return medications()
    .query(Q.where('patient_id', patientId), Q.sortBy('time_of_day', Q.asc))
    .observe() as unknown as Obs<Medication[]>;
}

/** Active daily tasks for a patient. Elder Home + Care tab. */
export function observeActiveDailyTasks(patientId: string): Obs<DailyTask[]> {
  return dailyTasks()
    .query(Q.where('patient_id', patientId), Q.where('active', true), Q.sortBy('created_at', Q.asc))
    .observe() as unknown as Obs<DailyTask[]>;
}

/** All daily tasks (active + inactive) for the Care tab's management list. */
export function observeAllDailyTasks(patientId: string): Obs<DailyTask[]> {
  return dailyTasks()
    .query(Q.where('patient_id', patientId), Q.sortBy('created_at', Q.asc))
    .observe() as unknown as Obs<DailyTask[]>;
}

/** Plain (non-reactive) fetch of active medications — used by the notification scheduler. */
export async function getActiveMedications(patientId: string): Promise<Medication[]> {
  return medications().query(Q.where('patient_id', patientId), Q.where('active', true)).fetch();
}

/** Plain (non-reactive) fetch of active daily tasks — used by the notification scheduler. */
export async function getActiveDailyTasks(patientId: string): Promise<DailyTask[]> {
  return dailyTasks().query(Q.where('patient_id', patientId), Q.where('active', true)).fetch();
}

function startOfTodayMs(now: Date = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function toDayKeyLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
