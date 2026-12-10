import { StyleSheet, Text, View } from 'react-native';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  /** Family members who haven't appeared in a round in `days`+ days. */
  names: string[];
  days: number;
};

/**
 * A gentle nudge, never an alarm — attention/attentionBg tokens only (no red
 * anywhere in this app, CLAUDE.md), and "might be worth a quick check-in"
 * phrasing, matching localSummary.ts's established framing.
 */
export function CheckInBanner({ names, days }: Props) {
  if (names.length === 0) return null;

  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const verb = names.length === 1 ? "hasn't" : "haven't";

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        {who} {verb} come up in a game in {days}+ days — might be worth a quick check-in.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: touchTarget.spacing,
    borderRadius: 16,
    backgroundColor: colors.attentionBg,
  },
  text: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.clayDark,
    lineHeight: typography.caregiver.body * 1.4,
  },
});
