import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { FamilyPhoto } from '@/components/family-photo';
import type FamilyEntity from '@/db/models/FamilyEntity';
import { observeFamilyEntities } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';

/** Read-only browse of family members — editing stays a caregiver-only action. */
export default function ElderFamilyScreen() {
  const { patient } = usePatient();
  const entities = useObservable<FamilyEntity[]>(
    () => (patient ? observeFamilyEntities(patient.id) : null),
    [patient?.id],
    [],
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Your Family</Text>

      {entities.map((entity) => (
        <View key={entity.id} style={styles.card}>
          <FamilyPhoto uri={entity.photoUri} name={entity.entityName} size={88} />
          <View style={styles.cardText}>
            <Text style={styles.name}>{entity.entityName}</Text>
            <Text style={styles.relationship}>{entity.relationshipLabel}</Text>
            {entity.contextNote ? <Text style={styles.note}>{entity.contextNote}</Text> : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: touchTarget.spacing,
    gap: touchTarget.spacing,
  },
  heading: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: touchTarget.spacing,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
  },
  relationship: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
  note: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
  },
});
