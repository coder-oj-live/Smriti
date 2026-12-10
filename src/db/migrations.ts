/**
 * WatermelonDB migrations — keeps existing installs' local databases in sync
 * with schema.ts without losing data. Every schema.ts version bump needs a
 * matching step here.
 */

import { addColumns, createTable, schemaMigrations } from '@nozbe/watermelondb/Schema/migrations';

export default schemaMigrations({
  migrations: [
    {
      toVersion: 3,
      steps: [
        addColumns({
          table: 'patient_profiles',
          columns: [{ name: 'photo_uri', type: 'string', isOptional: true }],
        }),
        addColumns({
          table: 'caregiver_profiles',
          columns: [{ name: 'call_order', type: 'number', isOptional: true }],
        }),
        createTable({
          name: 'medications',
          columns: [
            { name: 'patient_id', type: 'string', isIndexed: true },
            { name: 'name', type: 'string' },
            { name: 'dosage_note', type: 'string' },
            { name: 'time_of_day', type: 'string' },
            { name: 'active', type: 'boolean' },
            { name: 'last_taken_at', type: 'number', isOptional: true },
          ],
        }),
        createTable({
          name: 'daily_tasks',
          columns: [
            { name: 'patient_id', type: 'string', isIndexed: true },
            { name: 'label', type: 'string' },
            { name: 'time_of_day', type: 'string', isOptional: true },
            { name: 'active', type: 'boolean' },
            { name: 'created_at', type: 'number' },
            { name: 'last_completed_at', type: 'number', isOptional: true },
          ],
        }),
      ],
    },
    {
      toVersion: 2,
      steps: [
        createTable({
          name: 'round_results',
          columns: [
            { name: 'game_session_id', type: 'string', isIndexed: true },
            { name: 'family_entity_id', type: 'string', isIndexed: true },
            { name: 'outcome', type: 'string' },
            { name: 'error_tag', type: 'string', isOptional: true },
            { name: 'responded_at', type: 'number' },
          ],
        }),
      ],
    },
  ],
});
