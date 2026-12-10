import { StyleSheet, Text, View } from 'react-native';

import { colors, touchTarget, typography } from '../tokens';

/**
 * The one and only post-answer feedback surface. Games route ALL reaction to an
 * answer through here, so there is a single place to guarantee the no-red rule:
 *
 *   - 'positive' → steady green band, affirming copy
 *   - 'guide'    → warm amber band, "here's the one" copy
 *
 * There is no 'wrong' / 'error' tone. `null` renders nothing (during the prompt).
 */
export type FeedbackTone = 'positive' | 'guide';

type Props = {
  tone: FeedbackTone | null;
  text: string;
};

export function GameFeedback({ tone, text }: Props) {
  if (!tone) return <View style={styles.spacer} />;

  const isPositive = tone === 'positive';
  return (
    <View
      style={[styles.band, isPositive ? styles.positive : styles.guide]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Text style={[styles.text, isPositive ? styles.textPositive : styles.textGuide]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  spacer: {
    minHeight: touchTarget.comfortable,
  },
  band: {
    minHeight: touchTarget.comfortable,
    justifyContent: 'center',
    paddingHorizontal: touchTarget.spacing * 1.5,
    borderRadius: 16,
  },
  positive: {
    backgroundColor: colors.steadyBg,
  },
  guide: {
    backgroundColor: colors.attentionBg,
  },
  text: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.body,
    textAlign: 'center',
  },
  textPositive: {
    color: colors.steady,
  },
  textGuide: {
    color: colors.clayDark,
  },
});
