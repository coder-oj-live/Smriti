-- SIH26003 Memory & Cognitive Gaming App — initial schema.
--
-- Mirrors src/db/schema.ts (WatermelonDB appSchema version 1) exactly:
--   string  -> text            number -> bigint (timestamps) / numeric (metrics)
--   boolean -> boolean         isOptional -> nullable (else NOT NULL)
--   isIndexed -> btree index
-- WatermelonDB row ids are strings, so foreign keys are text -> patient_profiles.id.
-- server_created_at / server_updated_at exist only for the sync layer and have
-- no counterpart column in the local schema.

create extension if not exists "pgcrypto";

-- patient_profiles --------------------------------------------------------------
create table if not exists patient_profiles (
  id                 text primary key default gen_random_uuid()::text,
  full_name          text not null,
  district           text not null,
  preferred_language text not null,
  synced_at          bigint,
  server_created_at  timestamptz not null default now(),
  server_updated_at  timestamptz not null default now()
);

-- caregiver_profiles ----------------------------------------------------------
create table if not exists caregiver_profiles (
  id                text primary key default gen_random_uuid()::text,
  patient_id        text not null references patient_profiles (id) on delete cascade,
  full_name         text not null,
  phone             text not null,
  relationship      text not null,
  notify_channel    text not null,
  server_created_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);
create index if not exists caregiver_profiles_patient_id_idx
  on caregiver_profiles (patient_id);

-- family_entities -----------------------------------------------------------
create table if not exists family_entities (
  id                 text primary key default gen_random_uuid()::text,
  patient_id         text not null references patient_profiles (id) on delete cascade,
  entity_name        text not null,
  relationship_label text not null,
  photo_uri          text not null,
  audio_note_uri     text,
  context_note       text,
  server_created_at  timestamptz not null default now(),
  server_updated_at  timestamptz not null default now()
);
create index if not exists family_entities_patient_id_idx
  on family_entities (patient_id);

-- game_sessions -----------------------------------------------------------------
create table if not exists game_sessions (
  id                text primary key default gen_random_uuid()::text,
  patient_id        text not null references patient_profiles (id) on delete cascade,
  game_type         text not null,
  started_at        bigint not null,
  completed_at      bigint,
  accuracy_pct      numeric not null,
  avg_response_ms   numeric not null,
  error_tags        text not null,
  difficulty_level  integer not null,
  synced            boolean not null,
  server_created_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);
create index if not exists game_sessions_patient_id_idx
  on game_sessions (patient_id);
