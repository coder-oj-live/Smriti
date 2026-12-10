/**
 * Seed data for first launch, demos, and local development.
 *
 * Keys use the WatermelonDB column names (snake_case) so the seed runner can
 * map them straight onto model fields. See src/seed/seedRunner.ts.
 *
 * ⚠️ photo_uri / audio_note_uri below point at files like 'seed/biswajit.jpg'
 * that are NOT bundled yet. See assets/seed/README.md. Until they exist the
 * FamilyPhoto component falls back to an initials placeholder.
 *
 * Phase 7: refreshed to a fictional demo family. This only affects a
 * *fresh* local database — runFirstLaunchSeed() only seeds when
 * patient_profiles is empty, so an existing local install keeps its data
 * until the dev-only reset button is used deliberately.
 */

export const seedPatient = {
  full_name: 'Hridya',
  district: 'Jorhat, Assam',
  preferred_language: 'as',
};

export const seedFamilyEntities = [
  {
    entity_name: 'Biswajit',
    relationship_label: 'Husband',
    photo_uri: 'seed/biswajit.jpg',
    audio_note_uri: 'seed/biswajit_hello.m4a',
    context_note: 'Retired schoolteacher, still tends the vegetable patch every morning',
  },
  {
    entity_name: 'Jahnavi',
    relationship_label: 'Daughter',
    photo_uri: 'seed/jahnavi.jpg',
    audio_note_uri: 'seed/jahnavi_hello.m4a',
    context_note: 'Works in Guwahati, calls every Sunday evening after the 6 o’clock news',
  },
  {
    entity_name: 'Suvendu',
    relationship_label: 'Son',
    photo_uri: 'seed/suvendu.jpg',
    context_note: 'Lives nearby, drops by most evenings on his way home from work',
  },
  {
    entity_name: 'Nabanita',
    relationship_label: 'Neighbour',
    photo_uri: 'seed/nabanita.jpg',
    context_note: 'Brings vegetables from the Sunday market on her way back',
  },
];

export const seedGameSessions = [
  { game_type: 'who_is_this', accuracy_pct: 80, avg_response_ms: 3100, error_tags: '[]', difficulty_level: 2 },
  { game_type: 'morning_path', accuracy_pct: 70, avg_response_ms: 4300, error_tags: '["sequence"]', difficulty_level: 2 },
  { game_type: 'who_is_this', accuracy_pct: 60, avg_response_ms: 4900, error_tags: '["name_recall","name_recall"]', difficulty_level: 1 },
];
