import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const REMINDER_CHANNEL_ID = 'reminders';

let didSetup = false;

/**
 * Registers the foreground notification handler and (Android) the single
 * "Reminders" channel used for both medication and daily-task nudges. Call
 * once at app boot. Idempotent.
 */
export function setupNotifications(): void {
  if (didSetup) return;
  didSetup = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch((error) => {
      if (__DEV__) console.warn('[notifications] channel setup failed', error);
    });
  }
}

export { REMINDER_CHANNEL_ID };
