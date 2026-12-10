import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FamilyPhoto } from '@/components/family-photo';

import { colors, touchTarget, typography } from '../tokens';

type Props = {
  /** The on-screen question. Its spoken twin is played by useGame. */
  text: string;
  /** Optional prompt image (e.g. the face in "Who is this?"). */
  imageUri?: string | null;
  /** Name for the image's accessibility label / initials fallback. */
  imageName?: string;
  /** Re-speak / replay the prompt. */
  onRepeat: () => void;
  /** "Say it again" vs "Play again" wording for audio-led games. */
  repeatLabel?: string;
  /** Small honest note under the question (e.g. placeholder-media disclosure). */
  subtext?: string;
};

/**
 * The prompt area: a large question, an optional picture, and an always-present
 * button to hear it again. Visual is always shown even when speech is playing —
 * the two are paired, never either/or (CLAUDE.md).
 */
export function GamePrompt({
  text,
  imageUri,
  imageName = '',
  onRepeat,
  repeatLabel = 'Say it again',
  subtext,
}: Props) {
  return (
    <View style={styles.wrap}>
      {imageUri !== undefined && (
        <FamilyPhoto uri={imageUri} name={imageName} size={200} />
      )}
      <Text style={styles.text}>{text}</Text>
      {subtext ? <Text style={styles.subtext}>{subtext}</Text> : null}
      <Pressable
        onPress={onRepeat}
        accessibilityRole="button"
        accessibilityLabel={repeatLabel}
        style={styles.repeat}
      >
        <Text style={styles.repeatText}>{repeatLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: touchTarget.spacing,
  },
  text: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
    textAlign: 'center',
  },
  subtext: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  repeat: {
    minHeight: touchTarget.minimum,
    paddingHorizontal: touchTarget.spacing * 1.5,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  repeatText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
});
