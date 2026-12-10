/**
 * Schedules/cancels the local daily reminders behind medications and daily
 * tasks. A gentle nudge only — CLAUDE.md's framing guardrail: never medical
 * compliance tracking, so notification copy stays plain and warm.
 *
 * Each row gets a deterministic notification identifier (`med-<id>` /
 * `task-<id>`) so editing a row cancels-and-reschedules rather than
 * accumulating duplicates.
 */

import * as Notifications from 'expo-notifications';

import { getActiveDailyTasks, getActiveMedications } from '@/db/queries';
import type DailyTask from '@/db/models/DailyTask';
import type Medication from '@/db/models/Medication';

import { ensureNotificationPermission } from './permissions';
import { REMINDER_CHANNEL_ID } from './setup';

function parseTimeOfDay(value: string): { hour: number; minute: number } {
  const [h, m] = value.split(':').map((part) => Number.parseInt(part, 10));
  return {
    hour: Number.isFinite(h) ? h : 8,
    minute: Number.isFinite(m) ? m : 0,
  };
}

async function cancelReminder(identifier: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch (error) {
    if (__DEV__) console.warn(`[notifications] cancel failed for ${identifier}`, error);
  }
}

export async function scheduleMedicationReminder(medication: Medication): Promise<void> {
  const identifier = `med-${medication.id}`;
  await cancelReminder(identifier);
  if (!medication.active) return;

  const { hour, minute } = parseTimeOfDay(medication.timeOfDay);
  try {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'A gentle reminder',
        body: `${medication.name} — ${medication.dosageNote}`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch (error) {
    if (__DEV__) console.warn(`[notifications] schedule failed for ${identifier}`, error);
  }
}

export async function scheduleTaskReminder(task: DailyTask): Promise<void> {
  const identifier = `task-${task.id}`;
  await cancelReminder(identifier);
  if (!task.active || !task.timeOfDay) return;

  const { hour, minute } = parseTimeOfDay(task.timeOfDay);
  try {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'A gentle reminder',
        body: task.label,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch (error) {
    if (__DEV__) console.warn(`[notifications] schedule failed for ${identifier}`, error);
  }
}

export async function cancelMedicationReminder(medicationId: string): Promise<void> {
  return cancelReminder(`med-${medicationId}`);
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  return cancelReminder(`task-${taskId}`);
}

/**
 * Re-syncs every active reminder for a patient against what's currently in
 * the DB. Call after any add/edit/toggle in the Care tab, and once at app
 * boot (schedules can be lost across reinstalls/some OS updates).
 */
export async function resyncAllReminders(patientId: string): Promise<void> {
  const granted = await ensureNotificationPermission();
  if (!granted) {
    if (__DEV__) console.log('[notifications] permission not granted, skipping resync');
    return;
  }

  const [meds, tasks] = await Promise.all([
    getActiveMedications(patientId),
    getActiveDailyTasks(patientId),
  ]);

  await Promise.all([
    ...meds.map(scheduleMedicationReminder),
    ...tasks.map(scheduleTaskReminder), // scheduleTaskReminder itself no-ops without a timeOfDay
  ]);

  if (__DEV__) {
    console.log(`[notifications] resynced ${meds.length} medication + ${tasks.length} task reminders`);
  }
}
