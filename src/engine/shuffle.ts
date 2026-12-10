/** Fisher–Yates shuffle. Returns a new array; does not mutate the input. */
export function shuffle<T>(items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pick up to `count` items from `pool`, excluding anything in `exclude`. */
export function sample<T>(pool: readonly T[], count: number, exclude: readonly T[] = []): T[] {
  const available = pool.filter((item) => !exclude.includes(item));
  return shuffle(available).slice(0, count);
}
