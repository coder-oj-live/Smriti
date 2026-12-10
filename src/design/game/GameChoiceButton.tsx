import { Pressable, StyleSheet, Text } from 'react-native';

import { FamilyPhoto } from '@/components/family-photo';

import { colors, touchTarget, typography } from '../tokens';

/** How this choice should read after an answer is locked in. */
export type ChoiceHighlight = 'none' | 'correct' | 'chosen';

type Props = {
  label: string;
  imageUri?: string | null;
  onPress: () => void;
  disabled?: boolean;
  highlight?: ChoiceHighlight;
};

/**
 * A primary game-answer button. Meets the 88pt comfortable tap target
 * (CLAUDE.md). After an answer:
 *   - the correct choice is lifted in `steady` (never a green "success" flash),
 *   - a chosen-but-not-correct choice simply dims — there is no red/"wrong"
 *     treatment anywhere.
 */
export function GameChoiceButton({
  label,
  imageUri,
  onPress,
  disabled = false,
  highlight = 'none',
}: Props) {
  const isCorrect = highlight === 'correct';
  const isChosenMiss = highlight === 'chosen';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: isCorrect || isChosenMiss }}
      style={[
        styles.button,
        isCorrect && styles.correct,
        isChosenMiss && styles.chosenMiss,
      ]}
    >
      {imageUri !== undefined && (
        <FamilyPhoto uri={imageUri} name={label} size={72} />
      )}
      <Text
        style={[styles.label, isCorrect && styles.labelOnCorrect]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    gap: touchTarget.spacing,
    paddingVertical: touchTarget.spacing,
    paddingHorizontal: touchTarget.spacing * 1.25,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  correct: {
    backgroundColor: colors.steady,
    borderColor: colors.steady,
  },
  chosenMiss: {
    opacity: 0.55,
  },
  label: {
    flex: 1,
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
  },
  labelOnCorrect: {
    color: colors.surface,
  },
});
