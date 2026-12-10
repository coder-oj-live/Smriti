-- SIH26003 Memory & Cognitive Gaming App — round_results (schema v2).
--
-- Mirrors src/db/schema.ts / src/db/migrations.ts (WatermelonDB v1 -> v2)
-- exactly. One row per round of who_is_this / sound_match, tied to the
-- specific family member it was about — feeds the caregiver dashboard's
-- per-person recall sparklines. morning_path never writes here (no
-- per-person subject).
--
-- outcome is 'first_try' | 'guided' — same RoundOutcome union as the engine;
-- there is deliberately no "wrong" value (CLAUDE.md's no-red-state rule).

create table if not exists round_results (
  id                text primary key default gen_random_uuid()::text,
  game_session_id   text not null references game_sessions (id) on delete cascade,
  family_entity_id  text not null references family_entities (id) on delete cascade,
  outcome           text not null,
  error_tag         text,
  responded_at      bigint not null,
  server_created_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now()
);
create index if not exists round_results_game_session_id_idx
  on round_results (game_session_id);
create index if not exists round_results_family_entity_id_idx
  on round_results (family_entity_id);
