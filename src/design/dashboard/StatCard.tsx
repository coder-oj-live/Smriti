import { StyleSheet, Text, View } from 'react-native';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  label: string;
  value: string;
  sublabel?: string;
};

/** A small, calm stat tile — used side by side for medication + task status. */
export function StatCard({ label, value, sublabel }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {sublabel ? <Text style={styles.sublabel}>{sublabel}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 4,
    padding: touchTarget.spacing,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  label: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.label,
    color: colors.slate,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline,
    color: colors.ink,
  },
  sublabel: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
});
