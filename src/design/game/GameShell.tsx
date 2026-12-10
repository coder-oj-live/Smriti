import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  /** 0-based index of the current round. */
  roundIndex: number;
  totalRounds: number;
  onQuit: () => void;
  /** Prompt + choices. */
  children: ReactNode;
  /** The GameFeedback element, pinned to the bottom. */
  feedback: ReactNode;
};

/**
 * Shared frame for every game: a calm progress row (dots, never a score),
 * a large "Done" exit, the game body, and a fixed feedback slot at the bottom
 * so the layout never jumps when feedback appears.
 */
export function GameShell({ roundIndex, totalRounds, onQuit, children, feedback }: Props) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.dots} accessibilityLabel={`Question ${roundIndex + 1} of ${totalRounds}`}>
          {Array.from({ length: totalRounds }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i <= roundIndex ? styles.dotOn : styles.dotOff]}
            />
          ))}
        </View>
        <Pressable
          onPress={onQuit}
          accessibilityRole="button"
          accessibilityLabel="Done, leave the game"
          style={styles.quit}
        >
          <Text style={styles.quitText}>Done</Text>
        </Pressable>
      </View>

      <View style={styles.body}>{children}</View>

      <View style={styles.feedbackSlot}>{feedback}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: touchTarget.spacing,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: touchTarget.spacing,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dotOn: {
    backgroundColor: colors.slate,
  },
  dotOff: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.slate,
  },
  quit: {
    minHeight: touchTarget.minimum,
    minWidth: touchTarget.minimum,
    paddingHorizontal: touchTarget.spacing,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.slate,
  },
  quitText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: touchTarget.spacing * 1.5,
  },
  feedbackSlot: {
    paddingVertical: touchTarget.spacing,
  },
});
