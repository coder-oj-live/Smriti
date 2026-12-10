import { Slot, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { TabBar, type TabDefinition } from '@/design/TabBar';
import { colors } from '@/design/tokens';

const TABS: readonly TabDefinition[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', href: '/home' },
  { key: 'family', label: 'Family', icon: 'people-outline', href: '/family' },
  { key: 'call', label: 'Call', icon: 'call-outline', href: '/call' },
];

/**
 * Elder Mode route group — large type, high contrast, voice + visual paired.
 * The tab bar hides inside a game, same full-bleed rule as the root
 * ModeToggle: nothing should compete with a round or offer an accidental way
 * out mid-answer.
 */
export default function ElderLayout() {
  const pathname = usePathname();
  const inGame = pathname.startsWith('/games');

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Slot />
      </View>
      {!inGame && <TabBar tabs={TABS} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
});
