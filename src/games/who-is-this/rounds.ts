import { sample, shuffle } from '@/engine';
import type { GameChoice, GameRound } from '@/engine';
import type FamilyEntity from '@/db/models/FamilyEntity';

/** Choices per round. Grows by one at higher difficulty, capped by cast size. */
function choiceCount(difficulty: number, castSize: number): number {
  return Math.min(castSize, difficulty >= 4 ? 4 : 3);
}

/** How many rounds to play. */
function roundCount(difficulty: number, castSize: number): number {
  return Math.min(castSize, 3 + Math.max(0, difficulty - 1));
}

/**
 * Build "Who is this?" rounds from the patient's family entities: show a face,
 * pick the name. Needs at least two entities (one correct + one distractor);
 * returns [] otherwise so the screen can show a gentle "add photos first" note.
 */
export function buildWhoIsThisRounds(
  entities: FamilyEntity[],
  difficulty: number,
): GameRound[] {
  if (entities.length < 2) return [];

  const names = entities.map((e) => e.entityName);
  const nChoices = choiceCount(difficulty, entities.length);
  const subjects = shuffle(entities).slice(0, roundCount(difficulty, entities.length));

  return subjects.map((subject, i): GameRound => {
    const distractors = sample(names, nChoices - 1, [subject.entityName]);
    const choices: GameChoice[] = shuffle([
      { id: `${subject.id}-correct`, label: subject.entityName, isCorrect: true },
      ...distractors.map((name, d) => ({
        id: `${subject.id}-d${d}`,
        label: name,
        isCorrect: false,
      })),
    ]);

    return {
      id: `who-${subject.id}-${i}`,
      kind: 'pick_one',
      prompt: 'Who is this?',
      speech: 'Who is this?',
      imageUri: subject.photoUri,
      choices,
      errorTag: 'face_recall',
      guideText: `This is ${subject.entityName}, your ${subject.relationshipLabel.toLowerCase()}.`,
      familyEntityId: subject.id,
    };
  });
}
