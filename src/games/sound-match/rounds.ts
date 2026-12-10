import { sample, shuffle } from '@/engine';
import type { GameChoice, GameRound } from '@/engine';
import type FamilyEntity from '@/db/models/FamilyEntity';

/** URIs the app can actually load (mirrors FamilyPhoto's check). */
const LOADABLE_URI = /^(https?:|file:|data:|content:|asset:)/i;

function roundCount(difficulty: number, castSize: number): number {
  return Math.min(castSize, 3 + Math.max(0, difficulty - 1));
}

/**
 * "Sound & Voice Match" — hear a clip, tap the person.
 *
 * Real per-person recordings aren't bundled yet (see assets/seed/README.md), so
 * when `audioNoteUri` isn't a loadable file we fall back to a short TTS line —
 * the same graceful-placeholder approach as the family photos. With the
 * fallback the clip names the person, so it plays as an audio→photo match; the
 * true voice-recognition version arrives with real audio.
 */
export function buildSoundMatchRounds(
  entities: FamilyEntity[],
  difficulty: number,
): GameRound[] {
  if (entities.length < 2) return [];

  const nChoices = Math.min(entities.length, 3);
  const subjects = shuffle(entities).slice(0, roundCount(difficulty, entities.length));

  return subjects.map((subject, i): GameRound => {
    const distractors = sample(entities, nChoices - 1, [subject]);
    const choices: GameChoice[] = shuffle([
      {
        id: `${subject.id}-correct`,
        label: subject.entityName,
        imageUri: subject.photoUri,
        isCorrect: true,
      },
      ...distractors.map((d, idx) => ({
        id: `${subject.id}-d${idx}`,
        label: d.entityName,
        imageUri: d.photoUri,
        isCorrect: false,
      })),
    ]);

    const realClip =
      subject.audioNoteUri && LOADABLE_URI.test(subject.audioNoteUri)
        ? subject.audioNoteUri
        : null;
    const speech = realClip
      ? 'Whose voice is this?'
      : `Whose voice is this? Hello, it's ${subject.entityName}.`;

    return {
      id: `sound-${subject.id}-${i}`,
      kind: 'pick_one',
      prompt: 'Whose voice is this?',
      speech,
      audioUri: realClip,
      choices,
      errorTag: 'voice_recall',
      guideText: `That was ${subject.entityName}, your ${subject.relationshipLabel.toLowerCase()}.`,
      familyEntityId: subject.id,
    };
  });
}
