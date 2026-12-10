import * as Notifications from 'expo-notifications';

/** Checks, and requests if needed, local notification permission. Never throws. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (error) {
    if (__DEV__) console.warn('[notifications] permission check failed', error);
    return false;
  }
}
