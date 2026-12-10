-- SIH26003 Memory & Cognitive Gaming App — Phase 7 (schema v3).
--
-- Mirrors src/db/schema.ts / src/db/migrations.ts (WatermelonDB v2 -> v3)
-- exactly: patient_profiles.photo_uri, caregiver_profiles.call_order, and
-- two new tables (medications, daily_tasks).

alter table patient_profiles
  add column if not exists photo_uri text;

-- null = not shown on the elder Call tab; otherwise ascending priority
-- (lower = called first).
alter table caregiver_profiles
  add column if not exists call_order integer;

-- medications --------------------------------------------------------------
-- One row per scheduled time (a twice-daily medicine is two rows sharing
-- `name`). A gentle reminder, never a compliance record — last_taken_at only
-- drives the elder UI's "already shown today" state.
create table if not exists medications (
  id                text primary key default gen_random_uuid()::text,
  patient_id        text not null references patient_profiles (id) on delete cascade,
  name              text not null,
  dosage_note       text not null,
  time_of_day       text not null,
  active            boolean not null,
  last_taken_at     bigint,
  server_created_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);
create index if not exists medications_patient_id_idx
  on medications (patient_id);

-- daily_tasks ----------------------------------------------------------------
-- Deliberately minimal: no due dates, priorities, or categories.
create table if not exists daily_tasks (
  id                  text primary key default gen_random_uuid()::text,
  patient_id          text not null references patient_profiles (id) on delete cascade,
  label               text not null,
  time_of_day         text,
  active              boolean not null,
  created_at          bigint not null,
  last_completed_at   bigint,
  server_created_at   timestamptz not null default now(),
  server_updated_at   timestamptz not null default now()
);
create index if not exists daily_tasks_patient_id_idx
  on daily_tasks (patient_id);
