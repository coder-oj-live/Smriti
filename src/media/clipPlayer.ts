/**
 * Plays a short recorded clip once — a family member's voice note. Used by
 * Sound & Voice Match when a round has a real (non-placeholder) audio file.
 *
 * This did not exist before: no game ever played a recorded clip. Phase 6's
 * add-family-member.tsx only ever previewed a clip on its own screen, via its
 * own useAudioPlayer instance — nothing wired that file into a game. This is
 * that wiring, not a fix to a previously-working path.
 */

import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

let current: AudioPlayer | null = null;

function releaseCurrent(): void {
  try {
    current?.remove();
  } catch {
    // no-op — nothing to release
  } finally {
    current = null;
  }
}

/**
 * Plays `uri` once, replacing whatever was playing before. Never throws into
 * the caller — a game round must keep moving even if a clip fails to play.
 * Logs (dev-only) the exact uri, whether the synchronous call succeeded or
 * threw, and the async load/playback status once it's known.
 */
export function playClip(uri: string): void {
  if (__DEV__) console.log(`[clipPlayer] play() -> ${uri}`);
  releaseCurrent();

  try {
    const player = createAudioPlayer(uri);
    current = player;

    if (__DEV__) {
      player.addListener('playbackStatusUpdate', (status) => {
        console.log(
          `[clipPlayer] status ${uri}:`,
          `isLoaded=${status.isLoaded} playing=${status.playing}`,
          `didJustFinish=${status.didJustFinish} duration=${status.duration}`,
        );
      });
    }

    player.play();
    if (__DEV__) console.log(`[clipPlayer] play() call succeeded (synchronously) for ${uri}`);
  } catch (error) {
    if (__DEV__) console.warn(`[clipPlayer] play() threw for ${uri}`, error);
  }
}

export function stopClip(): void {
  try {
    current?.pause();
  } catch {
    // no-op
  }
}
