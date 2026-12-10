import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getRoundResultsForEntity,
  getRoundResultsForEntitySinceDays,
  observeFamilyEntities,
} from '@/db/queries';
import type FamilyEntity from '@/db/models/FamilyEntity';
import type RoundResult from '@/db/models/RoundResult';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { FamilyMemberCard } from '@/design/dashboard';
import { colors, touchTarget, typography } from '@/design/tokens';

/** How many recent rounds feed each family member's sparkline. */
const SPARKLINE_POINTS = 8;
/** The rolling window behind each card's "N of M remembered this week" stat. */
const WEEK_DAYS = 7;

/** Per family member: recent-N round results (sparkline) + this-week's (stat). */
function useRoundResultsByEntity(entities: FamilyEntity[]): {
  trend: Record<string, RoundResult[]>;
  week: Record<string, RoundResult[]>;
} {
  const [trend, setTrend] = useState<Record<string, RoundResult[]>>({});
  const [week, setWeek] = useState<Record<string, RoundResult[]>>({});

  useEffect(() => {
    if (entities.length === 0) {
      setTrend({});
      setWeek({});
      return;
    }
    let cancelled = false;
    Promise.all([
      Promise.all(
        entities.map((entity) =>
          getRoundResultsForEntity(entity.id, SPARKLINE_POINTS).then(
            (rows) => [entity.id, rows] as const,
          ),
        ),
      ),
      Promise.all(
        entities.map((entity) =>
          getRoundResultsForEntitySinceDays(entity.id, WEEK_DAYS).then(
            (rows) => [entity.id, rows] as const,
          ),
        ),
      ),
    ])
      .then(([trendPairs, weekPairs]) => {
        if (cancelled) return;
        setTrend(Object.fromEntries(trendPairs));
        setWeek(Object.fromEntries(weekPairs));
      })
      .catch((error) => {
        if (__DEV__) console.warn('[caregiver family] round results fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [entities]);

  return { trend, week };
}

export default function CaregiverFamilyScreen() {
  const router = useRouter();
  const { patient } = usePatient();

  const entities = useObservable<FamilyEntity[]>(
    () => (patient ? observeFamilyEntities(patient.id) : null),
    [patient?.id],
    [],
  );
  const { trend: roundResultsByEntity, week: weekRoundResultsByEntity } =
    useRoundResultsByEntity(entities);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.headline}>Family</Text>

        {entities.map((entity) => (
          <FamilyMemberCard
            key={entity.id}
            entity={entity}
            roundResults={roundResultsByEntity[entity.id] ?? []}
            weekRoundResults={weekRoundResultsByEntity[entity.id] ?? []}
          />
        ))}

        <Pressable
          onPress={() => router.push('/add-family-member')}
          accessibilityRole="button"
          accessibilityLabel="Add a family member"
          style={styles.addButton}
        >
          <Text style={styles.addButtonText}>+ Add family member</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: touchTarget.spacing,
    gap: touchTarget.spacing,
  },
  headline: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline,
    color: colors.ink,
  },
  addButton: {
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
  },
  addButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.slate,
  },
});
