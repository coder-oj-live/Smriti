import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, touchTarget, typography } from './tokens';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type TabDefinition = {
  key: string;
  label: string;
  /** Ionicons name, outline variant (active state swaps to the filled one). */
  icon: IoniconName;
  href: Href;
};

type Props = {
  tabs: readonly TabDefinition[];
};

/**
 * Hand-built bottom tab bar — not expo-router/ui's Tabs primitive. Mirrors the
 * exact architecture already proven at the root layout for the Elder/
 * Caregiver ModeToggle (Slot + pathname-driven chrome), rather than
 * introducing a second, unverified nested-navigator pattern. Large touch
 * targets throughout (CLAUDE.md: min 56pt everywhere).
 */
export function TabBar({ tabs }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const iconName = active ? (tab.icon.replace('-outline', '') as typeof tab.icon) : tab.icon;
        return (
          <Pressable
            key={tab.key}
            onPress={() => router.replace(tab.href)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
            style={styles.tab}
          >
            <Ionicons name={iconName} size={26} color={active ? colors.clay : colors.inkMuted} />
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.slate,
    backgroundColor: colors.surface,
  },
  tab: {
    flex: 1,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 8,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  labelActive: {
    fontFamily: typography.fontFamilyBold,
    color: colors.clay,
  },
});
