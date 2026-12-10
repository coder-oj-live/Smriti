import type { GameChoice } from './types';

/**
 * Recognized speech -> the choice it means, or null when there's no confident
 * match. Deliberately conservative: an ambiguous or low-confidence result
 * returns null rather than a best guess -- a misheard name (very common for
 * Indian names via ASR: "Sunita" -> "Sunitha"/"Sunida") must never silently
 * trigger a wrong-answer outcome the player didn't actually choose. Pure and
 * unit-testable, same as scoring.ts.
 */

// Combining diacritical marks (U+0300-U+036F), stripped after NFD
// decomposition so e.g. accented Latin letters compare as their base letter.
const DIACRITIC_MARKS = new RegExp('[̀-ͯ]', 'g');

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITIC_MARKS, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

/** Standard iterative Levenshtein edit distance. */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dist = Array.from({ length: rows }, (_, i) => [i, ...Array(cols - 1).fill(0)]);
  for (let j = 1; j < cols; j++) dist[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dist[i][j] = Math.min(
        dist[i - 1][j] + 1, // deletion
        dist[i][j - 1] + 1, // insertion
        dist[i - 1][j - 1] + cost, // substitution
      );
    }
  }
  return dist[rows - 1][cols - 1];
}

/** How many edits we'll tolerate relative to the label's length. */
function toleranceFor(label: string): number {
  return Math.max(1, Math.floor(label.length / 4));
}

export function matchSpokenAnswer(transcript: string, choices: GameChoice[]): string | null {
  const heard = normalize(transcript);
  if (!heard) return null;

  const withinTolerance = choices.filter((choice) => {
    const label = normalize(choice.label);
    if (!label) return false;
    if (heard === label || heard.includes(label) || label.includes(heard)) return true;
    return editDistance(heard, label) <= toleranceFor(label);
  });

  // Exactly one plausible choice: confident match. Zero or an ambiguous tie
  // between two+ choices: no match — safer than guessing.
  return withinTolerance.length === 1 ? withinTolerance[0].id : null;
}
