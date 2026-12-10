/**
 * Haptic feedback cues. Paired with (never a substitute for) the on-screen and
 * spoken feedback in a game.
 *
 * The no-red-state rule (CLAUDE.md) means a correct answer gets a physical
 * success buzz rather than a green flash, and a guided answer gets a soft,
 * neutral tap — nothing that reads as a buzzer/rejection.
 *
 * Android path uses `performAndroidHapticsAsync`, which does NOT require the
 * VIBRATE permission (unlike `notificationAsync`). All calls are best-effort.
 */

import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** A short, affirmative buzz — "yes, that's them". */
export function successCue(): void {
  run(() =>
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  );
}

/**
 * A gentle, neutral tap that accompanies a spoken correction. Deliberately not
 * `NotificationFeedbackType.Warning`/`Error` — a guided answer is not a failure.
 */
export function guideCue(): void {
  run(() =>
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  );
}

/** A light selection tick when a choice is tapped. */
export function selectCue(): void {
  run(() => Haptics.selectionAsync());
}

function run(fn: () => Promise<void>): void {
  try {
    fn().catch((error) => {
      if (__DEV__) console.warn('[haptics] cue failed', error);
    });
  } catch (error) {
    if (__DEV__) console.warn('[haptics] unavailable', error);
  }
}
