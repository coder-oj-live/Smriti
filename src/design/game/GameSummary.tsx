import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { speak } from '@/voice';
import type { GameResult } from '@/engine';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  result: GameResult;
  onPlayAgain: () => void;
  onDone: () => void;
};

/**
 * End-of-game screen. Positive framing only (CLAUDE.md no-red rule): it shows
 * how many were remembered on the first try — never a score, percentage, or
 * "wrong" count. The numeric accuracy still goes to game_sessions for the
 * caregiver view; it is not shown large here.
 */
export function GameSummary({ result, onPlayAgain, onDone }: Props) {
  const total = result.rounds.length;
  const remembered = result.rounds.filter((r) => r.outcome === 'first_try').length;

  const headline =
    remembered === total
      ? `You remembered every one — all ${total}.`
      : `You remembered ${remembered} of ${total}.`;
  const warmLine = 'Thank you for playing. Come back any time.';

  useEffect(() => {
    speak(`${headline} ${warmLine}`);
  }, [headline]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <Text style={styles.headline}>{headline}</Text>
        <Text style={styles.warm}>{warmLine}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={onPlayAgain}
          accessibilityRole="button"
          accessibilityLabel="Play again"
          style={[styles.action, styles.primary]}
        >
          <Text style={[styles.actionText, styles.primaryText]}>Play again</Text>
        </Pressable>
        <Pressable
          onPress={onDone}
          accessibilityRole="button"
          accessibilityLabel="Done"
          style={[styles.action, styles.secondary]}
        >
          <Text style={styles.actionText}>Done</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: touchTarget.spacing,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: touchTarget.spacing,
  },
  headline: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
    textAlign: 'center',
  },
  warm: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  actions: {
    gap: touchTarget.spacing,
    paddingBottom: touchTarget.spacing,
  },
  action: {
    minHeight: touchTarget.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
  },
  primary: {
    backgroundColor: colors.slate,
  },
  secondary: {
    backgroundColor: colors.surface,
  },
  actionText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
  },
  primaryText: {
    color: colors.surface,
  },
});
