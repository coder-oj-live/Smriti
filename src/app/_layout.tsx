import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Slot,
  ThemeProvider,
  usePathname,
  useRouter,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ModeToggle, type AppMode } from '@/design/ModeToggle';
import { MODE_ROUTES, ModeProvider, useMode } from '@/design/mode';
import { colors, touchTarget } from '@/design/tokens';
import { setupNotifications } from '@/notifications';
import { runFirstLaunchSeed } from '@/seed';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    'AtkinsonHyperlegible-Regular': require('@/assets/fonts/AtkinsonHyperlegible-Regular.ttf'),
    'AtkinsonHyperlegible-Bold': require('@/assets/fonts/AtkinsonHyperlegible-Bold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // First launch only: populate the local WatermelonDB with demo seed data.
  useEffect(() => {
    runFirstLaunchSeed().catch((error) => {
      console.warn('[seed] first-launch seed failed', error);
    });
  }, []);

  // Sets the Android notification channel + foreground handler once. Actual
  // scheduling is per-patient, via resyncAllReminders — called from the
  // caregiver Care tab on every add/edit/pause/resume/remove.
  useEffect(() => {
    setupNotifications();
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ModeProvider>
        <AnimatedSplashOverlay />
        <AppShell />
      </ModeProvider>
    </ThemeProvider>
  );
}

/**
 * App frame: the mode switch sits above every screen — except inside a game,
 * which runs full-bleed so nothing competes with the round or offers an
 * accidental way out mid-answer.
 */
function AppShell() {
  const { mode, setMode } = useMode();
  const router = useRouter();
  const pathname = usePathname();
  const inGame = pathname.startsWith('/games');

  const handleModeChange = (next: AppMode) => {
    setMode(next);
    router.replace(MODE_ROUTES[next]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {!inGame && (
        <View style={styles.toggleBar}>
          <ModeToggle mode={mode} onChange={handleModeChange} />
        </View>
      )}
      <View style={styles.content}>
        <Slot />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  toggleBar: {
    paddingHorizontal: touchTarget.spacing,
    paddingVertical: touchTarget.spacing,
  },
  content: {
    flex: 1,
  },
});
