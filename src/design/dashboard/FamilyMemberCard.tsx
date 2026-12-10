import { StyleSheet, Text, View } from 'react-native';

import { FamilyPhoto } from '@/components/family-photo';
import type FamilyEntity from '@/db/models/FamilyEntity';
import type RoundResult from '@/db/models/RoundResult';

import { colors, touchTarget, typography } from '../tokens';
import { Sparkline } from './Sparkline';

type Props = {
  entity: FamilyEntity;
  /** Oldest-first, from getRoundResultsForEntity — drives the trend line. */
  roundResults: RoundResult[];
  /** From getRoundResultsForEntitySinceDays — drives the "N of M" stat below it. */
  weekRoundResults: RoundResult[];
};

const MIN_POINTS_FOR_TREND = 2;

export function FamilyMemberCard({ entity, roundResults, weekRoundResults }: Props) {
  const values = roundResults.map((r) => (r.outcome === 'first_try' ? 1 : 0));
  const hasTrend = values.length >= MIN_POINTS_FOR_TREND;

  const weekTotal = weekRoundResults.length;
  const weekRemembered = weekRoundResults.filter((r) => r.outcome === 'first_try').length;

  let statText: string;
  if (roundResults.length === 0) {
    statText = 'Not played yet';
  } else if (weekTotal === 0) {
    statText = 'No rounds this week';
  } else {
    statText = `${weekRemembered} of ${weekTotal} remembered this week`;
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <FamilyPhoto uri={entity.photoUri} name={entity.entityName} size={56} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {entity.entityName}
          </Text>
          <Text style={styles.relationship} numberOfLines={1}>
            {entity.relationshipLabel}
          </Text>
        </View>
      </View>

      <View style={styles.trendRow}>
        {hasTrend ? (
          <Sparkline values={values} width={90} height={32} />
        ) : (
          <View style={styles.trendPlaceholder} />
        )}
        <Text style={styles.statText}>{statText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: touchTarget.spacing,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touchTarget.spacing,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline * 0.7,
    color: colors.ink,
  },
  relationship: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touchTarget.spacing,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.steadyBg,
  },
  trendPlaceholder: {
    width: 90,
    height: 32,
  },
  statText: {
    flex: 1,
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.ink,
  },
});
