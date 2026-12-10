import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, touchTarget, typography } from '@/design/tokens';
import { speak } from '@/voice';

type Props = {
  message: string;
  onDone: () => void;
};

/**
 * Shown when a game can't run yet (e.g. not enough family photos). Calm and
 * non-blaming — no red, no "error".
 */
export function GameUnavailable({ message, onDone }: Props) {
  useEffect(() => {
    speak(message);
  }, [message]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <Text style={styles.message}>{message}</Text>
      </View>
      <Pressable
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel="Done"
        style={styles.done}
      >
        <Text style={styles.doneText}>Done</Text>
      </Pressable>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
    textAlign: 'center',
  },
  done: {
    minHeight: touchTarget.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
    marginBottom: touchTarget.spacing,
  },
  doneText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
  },
});
