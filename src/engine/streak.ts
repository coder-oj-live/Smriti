/**
 * Day-streak computation for the elder Home screen. Pure — no DB, no React —
 * same testability as scoring.ts.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" in local time, so a streak lines up with the device's own day. */
export function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Consecutive days, counting back from today, with at least one entry in
 * `dayKeys` (distinct "YYYY-MM-DD" strings — see toDayKey). If today has no
 * entry yet, counting starts from yesterday instead, so "haven't played yet
 * today" doesn't zero out a real streak from the days before.
 */
export function computeDayStreak(dayKeys: string[], now: Date = new Date()): number {
  const days = new Set(dayKeys);
  if (days.size === 0) return 0;

  let cursor = new Date(now);
  if (!days.has(toDayKey(cursor))) {
    cursor = new Date(cursor.getTime() - MS_PER_DAY);
  }

  let streak = 0;
  while (days.has(toDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - MS_PER_DAY);
  }
  return streak;
}
