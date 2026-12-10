import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { speak } from '@/voice';

import { colors, touchTarget, typography } from './tokens';

export type AppMode = 'elder' | 'caregiver';

type ModeToggleProps = {
  /** Currently active mode. */
  mode: AppMode;
  /** Called when the user selects the other segment. */
  onChange: (mode: AppMode) => void;
};

type Segment = {
  mode: AppMode;
  label: string;
  /** Spoken on switch — voice + visual are always paired (CLAUDE.md). */
  announce: string;
};

const SEGMENTS: readonly Segment[] = [
  { mode: 'elder', label: 'Play', announce: 'Play mode' },
  { mode: 'caregiver', label: 'Family View', announce: 'Family View' },
];

/** Corner radius for the control shell. Not a token — sizing, not color. */
const RADIUS = 14;

/**
 * Full-width segmented control that switches the app between Elder ("Play") and
 * Caregiver ("Family View") modes. Segments meet the 56pt minimum tap target.
 */
export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  const handlePress = useCallback(
    (segment: Segment) => {
      if (segment.mode === mode) return;
      speak(segment.announce);
      onChange(segment.mode);
    },
    [mode, onChange],
  );

  return (
    <View style={styles.container} accessibilityRole="tablist">
      {SEGMENTS.map((segment) => {
        const selected = segment.mode === mode;
        return (
          <Pressable
            key={segment.mode}
            onPress={() => handlePress(segment)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={segment.label}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text
              style={[styles.label, selected ? styles.labelSelected : styles.labelIdle]}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    borderRadius: RADIUS,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: touchTarget.minimum,
    paddingHorizontal: touchTarget.spacing,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  segmentSelected: {
    backgroundColor: colors.slate,
  },
  label: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    textAlign: 'center',
  },
  labelIdle: {
    color: colors.inkMuted,
  },
  labelSelected: {
    color: colors.surface,
  },
});

export default ModeToggle;
