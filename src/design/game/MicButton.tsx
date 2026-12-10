import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SttState } from '@/voice';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  state: SttState;
  onPress: () => void;
  disabled?: boolean;
  /** Human-readable language name for the "not available" message. */
  languageName?: string;
};

const LABEL: Record<'idle' | 'listening' | 'processing' | 'no-match', string> = {
  idle: 'Say the name',
  listening: 'Listening…',
  processing: 'Thinking…',
  'no-match': "Didn't quite catch that",
};

/**
 * The mic affordance for a game round. Every state is rendered as visible
 * text and colour, never left to an audio cue alone (CLAUDE.md: voice +
 * visual always paired) — the OS may also play its own start-listening beep,
 * but that's a bonus cue, not the state's only signal.
 *
 * 'checking', 'unavailable', and 'no-permission' render as a calm,
 * buttonless note rather than a control — distinct wording for each, and
 * none of them are ever reachable by tapping (so there's no window where a
 * press could race a still-resolving availability check). Taps still work
 * exactly as before regardless of which of these is showing.
 */
export function MicButton({ state, onPress, disabled = false, languageName = 'this language' }: Props) {
  if (state === 'checking') {
    return <Text style={styles.unavailableNote}>Checking voice answers…</Text>;
  }
  if (state === 'no-recognizer') {
    return (
      <Text style={styles.unavailableNote}>
        Voice input isn't available on this device — please tap.
      </Text>
    );
  }
  if (state === 'unavailable') {
    return (
      <Text style={styles.unavailableNote}>
        Speech recognition isn't available in {languageName} on this device — please tap.
      </Text>
    );
  }
  if (state === 'no-permission') {
    return (
      <Text style={styles.unavailableNote}>
        Microphone access is off — you can still tap to answer.
      </Text>
    );
  }

  const active = state === 'listening' || state === 'processing';
  const canPress = !disabled && (state === 'idle' || state === 'no-match');

  return (
    <Pressable
      onPress={onPress}
      disabled={!canPress}
      accessibilityRole="button"
      accessibilityLabel={LABEL[state]}
      style={[styles.button, active && styles.buttonActive]}
    >
      <View style={[styles.dot, active && styles.dotActive]} />
      <Text style={[styles.label, active && styles.labelActive]}>{LABEL[state]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.minimum,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: touchTarget.spacing * 1.5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
    alignSelf: 'center',
  },
  buttonActive: {
    backgroundColor: colors.slate,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.slate,
  },
  dotActive: {
    backgroundColor: colors.surface,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
  labelActive: {
    color: colors.surface,
  },
  unavailableNote: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
