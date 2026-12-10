import { Slot } from 'expo-router';

import { TabBar, type TabDefinition } from '@/design/TabBar';
import { colors } from '@/design/tokens';
import { StyleSheet, View } from 'react-native';

const TABS: readonly TabDefinition[] = [
  { key: 'overview', label: 'Overview', icon: 'home-outline', href: '/overview' },
  { key: 'family', label: 'Family', icon: 'people-outline', href: '/family' },
  { key: 'care', label: 'Care', icon: 'heart-outline', href: '/care' },
  { key: 'settings', label: 'Settings', icon: 'settings-outline', href: '/settings' },
];

/** Caregiver Mode route group — denser layout, engagement/recall patterns. */
export default function CaregiverLayout() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Slot />
      </View>
      <TabBar tabs={TABS} />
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
