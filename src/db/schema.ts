/**
 * WatermelonDB schema — local persistence for the memory & cognitive gaming app.
 *
 * Supabase migrations in supabase/migrations/ must mirror this exactly
 * (see supabase/migrations/0001_initial_schema.sql, 0002_round_results.sql,
 * 0003_phase7.sql).
 *
 * Version history:
 *   v1 — patient_profiles, caregiver_profiles, family_entities, game_sessions
 *   v2 — + round_results (Phase 6: per-family-entity recall sparklines)
 *   v3 — + patient_profiles.photo_uri, caregiver_profiles.call_order,
 *        + medications, daily_tasks (Phase 7). See src/db/migrations.ts.
 */

import { appSchema, tableSchema } from '@nozbe/watermelondb';

export default appSchema({
  version: 3,
  tables: [
    tableSchema({
      name: 'patient_profiles',
      columns: [
        { name: 'full_name', type: 'string' },
        { name: 'district', type: 'string' },
        { name: 'preferred_language', type: 'string' },
        { name: 'synced_at', type: 'number', isOptional: true },
        { name: 'photo_uri', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'caregiver_profiles',
      columns: [
        { name: 'patient_id', type: 'string', isIndexed: true },
        { name: 'full_name', type: 'string' },
        { name: 'phone', type: 'string' },
        { name: 'relationship', type: 'string' },
        { name: 'notify_channel', type: 'string' },
        // null = not shown on the elder Call tab; otherwise ascending
        // priority (lower = called first). See Phase 7's Call tab / Settings.
        { name: 'call_order', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'family_entities',
      columns: [
        { name: 'patient_id', type: 'string', isIndexed: true },
        { name: 'entity_name', type: 'string' },
        { name: 'relationship_label', type: 'string' },
        { name: 'photo_uri', type: 'string' },
        { name: 'audio_note_uri', type: 'string', isOptional: true },
        { name: 'context_note', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'game_sessions',
      columns: [
        { name: 'patient_id', type: 'string', isIndexed: true },
        { name: 'game_type', type: 'string' },
        { name: 'started_at', type: 'number' },
        { name: 'completed_at', type: 'number', isOptional: true },
        { name: 'accuracy_pct', type: 'number' },
        { name: 'avg_response_ms', type: 'number' },
        { name: 'error_tags', type: 'string' },
        { name: 'difficulty_level', type: 'number' },
        { name: 'synced', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'round_results',
      columns: [
        { name: 'game_session_id', type: 'string', isIndexed: true },
        { name: 'family_entity_id', type: 'string', isIndexed: true },
        // 'first_try' | 'guided' — same RoundOutcome union as the engine's
        // RoundLog. No "wrong" state here either.
        { name: 'outcome', type: 'string' },
        { name: 'error_tag', type: 'string', isOptional: true },
        { name: 'responded_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'medications',
      columns: [
        { name: 'patient_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'dosage_note', type: 'string' },
        // One row per scheduled time — a twice-daily medicine is two rows
        // sharing the same `name`. "HH:MM", 24h.
        { name: 'time_of_day', type: 'string' },
        { name: 'active', type: 'boolean' },
        // Local "last marked taken" state, not a compliance log — the elder
        // UI just compares this date to today. Optional: never taken yet.
        { name: 'last_taken_at', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'daily_tasks',
      columns: [
        { name: 'patient_id', type: 'string', isIndexed: true },
        { name: 'label', type: 'string' },
        { name: 'time_of_day', type: 'string', isOptional: true },
        { name: 'active', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        // Same "last marked done" pattern as medications.last_taken_at.
        { name: 'last_completed_at', type: 'number', isOptional: true },
      ],
    }),
  ],
});
