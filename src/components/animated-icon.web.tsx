/**
 * Web isn't a target platform for this app (no web build has ever been
 * tested here — see CLAUDE.md), so the opening animation is native-only.
 * The native splash-screen handoff this overlay would otherwise do doesn't
 * apply on web either, so this stays a no-op rather than a half-built
 * duplicate of animated-icon.tsx.
 */
export function AnimatedSplashOverlay() {
  return null;
}
