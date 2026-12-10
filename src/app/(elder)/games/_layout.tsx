import { Stack } from 'expo-router';

import { colors } from '@/design/tokens';

/**
 * Game routes: no header, and swipe-back disabled so a round can't be dismissed
 * by accident mid-answer.
 */
export default function GamesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
