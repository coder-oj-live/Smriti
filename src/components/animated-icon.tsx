import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, typography } from '@/design/tokens';

/**
 * Smriti's opening animation — shown once on cold launch, then hands off to
 * whatever the app's normal entry flow already resolves to underneath
 * (src/app/index.tsx's redirect into the last-active mode; there is no
 * separate mode-picker screen). Offline, no network calls, instant.
 *
 * Timeline (matches the native splash's resting frame — same logo, same
 * position, same size — so there's no visible jump when this JS overlay
 * takes over from the native pre-JS splash):
 *   0.0-0.9s   logo pulses with a two-beat "lub-dub" heartbeat (scale only)
 *   0.3-1.1s   "Smriti" reveals left-to-right under the logo (Netflix-style
 *              wipe), with a warm clay sweep highlight riding the reveal edge
 *   1.1-2.2s   holds, fully revealed
 *   2.2s       hard cut straight through to whatever's already resolved
 *              underneath — no fade
 * Tappable anywhere to skip straight to that hard cut early.
 */
const HOLD_UNTIL_MS = 2200;
const WIPE_DELAY_MS = 300;
const WIPE_DURATION_MS = 800;
const SWEEP_WIDTH = 28;

export function AnimatedSplashOverlay() {
  const [nativeSplashHidden, setNativeSplashHidden] = useState(false);
  const [visible, setVisible] = useState(true);
  const [textWidth, setTextWidth] = useState(0);
  const finished = useRef(false);

  const heartbeatScale = useSharedValue(1);
  const revealWidth = useSharedValue(0);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setVisible(false);
  };

  useEffect(() => {
    if (!nativeSplashHidden || textWidth === 0) return;

    // Two-beat "lub-dub": a bigger first beat, a smaller second beat, settle.
    heartbeatScale.value = withSequence(
      withTiming(1.16, { duration: 180, easing: Easing.out(Easing.quad) }),
      withTiming(0.98, { duration: 110, easing: Easing.in(Easing.quad) }),
      withTiming(1.08, { duration: 150, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) }),
    );

    revealWidth.value = withDelay(
      WIPE_DELAY_MS,
      withTiming(textWidth, { duration: WIPE_DURATION_MS, easing: Easing.out(Easing.cubic) }),
    );

    const timer = setTimeout(finish, HOLD_UNTIL_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeSplashHidden, textWidth]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartbeatScale.value }],
  }));
  const clipStyle = useAnimatedStyle(() => ({
    width: revealWidth.value,
  }));
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: revealWidth.value - SWEEP_WIDTH / 2 }],
  }));

  if (!visible) return null;

  return (
    <Pressable
      style={styles.overlay}
      onPress={finish}
      accessibilityRole="button"
      accessibilityLabel="Skip"
      onLayout={() => {
        if (nativeSplashHidden) return;
        SplashScreen.hideAsync().finally(() => setNativeSplashHidden(true));
      }}
    >
      <Animated.View style={[styles.logo, logoStyle]}>
        <Image
          style={styles.logoImage}
          source={require('@/assets/images/pendant-transparent.png')}
          contentFit="contain"
        />
      </Animated.View>

      <View style={styles.wordmarkWrapper}>
        {/* Invisible — establishes the wrapper's natural size and measures it. */}
        <Text
          style={[styles.wordmark, styles.wordmarkInvisible]}
          onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}
        >
          <Text>Sm</Text>
          <Text>riti</Text>
        </Text>

        <Animated.View style={[styles.wordmarkClip, clipStyle]}>
          <Text style={styles.wordmark}>
            <Text style={styles.wordmarkInk}>Sm</Text>
            <Text style={styles.wordmarkClay}>riti</Text>
          </Text>
          <Animated.View style={[styles.sweep, sweepStyle]} pointerEvents="none" />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    zIndex: 1000,
  },
  logo: {
    width: 150,
    height: 157,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  wordmarkWrapper: {
    position: 'relative',
  },
  wordmark: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 40,
  },
  wordmarkInvisible: {
    opacity: 0,
  },
  wordmarkClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  wordmarkInk: {
    color: colors.ink,
  },
  wordmarkClay: {
    color: colors.clay,
  },
  sweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: SWEEP_WIDTH,
    backgroundColor: colors.clay,
    opacity: 0.3,
  },
});
