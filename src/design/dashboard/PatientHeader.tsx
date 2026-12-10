import { StyleSheet, Text, View } from 'react-native';

import { FamilyPhoto } from '@/components/family-photo';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  name: string;
  photoUri?: string | null;
};

/**
 * Small "whose care is this" header at the top of the caregiver Overview tab
 * (Part I) — oriented here rather than the elder Family tab, since the elder
 * already gets personalized by name on their own Home greeting (Part A); this
 * is genuinely new information for the caregiver.
 */
export function PatientHeader({ name, photoUri }: Props) {
  return (
    <View style={styles.row}>
      <FamilyPhoto uri={photoUri} name={name} size={48} />
      <View>
        <Text style={styles.eyebrow}>Family View for</Text>
        <Text style={styles.name}>{name}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touchTarget.spacing,
  },
  eyebrow: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  name: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline * 0.8,
    color: colors.ink,
  },
});
