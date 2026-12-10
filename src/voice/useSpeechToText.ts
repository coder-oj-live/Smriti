import { useCallback, useEffect, useRef, useState } from 'react';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';

import { speak } from './speech';
import {
  abortListening,
  checkOnDeviceAvailability,
  ensureSpeechPermission,
  startListening,
} from './stt';

export type SttState =
  | 'checking' // initial on-device capability probe
  | 'no-recognizer' // this device has no on-device speech engine at all
  | 'unavailable' // it has one, but no offline model for this locale
  | 'no-permission' // mic/speech permission denied
  | 'idle' // ready, not listening
  | 'listening' // capturing audio
  | 'processing' // captured, recognizing
  | 'no-match'; // finished, nothing matched — transient, then back to 'idle'

const NO_MATCH_DISPLAY_MS = 2500;
const NO_MATCH_SPEECH = "Didn't quite catch that. Try again, or tap one.";

/**
 * Drives one game round's optional voice-answer control.
 *
 * `onTranscript` receives the final recognized text and returns whether it
 * was understood (matched a choice, or otherwise handled) — `false` triggers
 * the same gentle "didn't catch that" treatment as a native no-match. This
 * hook never decides correctness itself, only capture + recognition state.
 *
 * Every state here is meant to be rendered visually (see MicButton) — no
 * state is ever communicated by sound alone (CLAUDE.md: voice + visual always
 * paired).
 */
export function useSpeechToText(locale: string, onTranscript: (text: string) => boolean) {
  const [state, setState] = useState<SttState>('checking');
  const noMatchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  // Dev-only: timestamps every STT event relative to the last start() call, so
  // the full started -> ... -> result/error sequence is visible in Metro logs.
  const sessionStartedAt = useRef<number | null>(null);
  const logEvent = useCallback((name: string, detail?: unknown) => {
    if (!__DEV__) return;
    const elapsed = sessionStartedAt.current != null ? Date.now() - sessionStartedAt.current : 0;
    // eslint-disable-next-line no-console
    console.log(`[stt] +${elapsed}ms ${name}`, detail ?? '');
  }, []);

  const applyAvailability = useCallback((result: Awaited<ReturnType<typeof checkOnDeviceAvailability>>) => {
    if (!mountedRef.current) return;
    if (result === 'available') setState('idle');
    else if (result === 'no-recognizer') setState('no-recognizer');
    else setState('unavailable');
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    setState('checking');
    checkOnDeviceAvailability(locale).then(applyAvailability);
    return () => {
      mountedRef.current = false;
      abortListening();
      if (noMatchTimer.current) clearTimeout(noMatchTimer.current);
    };
  }, [locale, applyAvailability]);

  const showNoMatch = useCallback(() => {
    speak(NO_MATCH_SPEECH);
    setState('no-match');
    if (noMatchTimer.current) clearTimeout(noMatchTimer.current);
    noMatchTimer.current = setTimeout(() => {
      // Only drop back to 'idle' — never override a 'no-recognizer' /
      // 'unavailable' / 'no-permission' determination made in the meantime.
      if (mountedRef.current) setState((current) => (current === 'no-match' ? 'idle' : current));
    }, NO_MATCH_DISPLAY_MS);
  }, []);

  useSpeechRecognitionEvent('start', () => logEvent('start (native)'));
  useSpeechRecognitionEvent('speechstart', () => {
    logEvent('speechstart — audio capture began');
    setState('listening');
  });
  useSpeechRecognitionEvent('speechend', () => {
    logEvent('speechend — audio capture ended, recognizing');
    setState('processing');
  });
  useSpeechRecognitionEvent('nomatch', () => {
    logEvent('nomatch — final result with no significant recognition');
    showNoMatch();
  });
  useSpeechRecognitionEvent('result', (event) => {
    if (!event.isFinal) return;
    const transcript = event.results[0]?.transcript?.trim();
    logEvent('result (final)', { transcript, confidence: event.results[0]?.confidence });
    if (!transcript) {
      showNoMatch();
      return;
    }
    const understood = onTranscriptRef.current(transcript);
    logEvent('result handled', { understood });
    if (understood) setState('idle');
    else showNoMatch();
  });
  useSpeechRecognitionEvent('error', (event) => {
    logEvent('error', { error: event.error, message: event.message, code: event.code });
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      setState('no-permission');
    } else if (event.error === 'language-not-supported') {
      setState('unavailable');
    } else if (event.error === 'audio-capture') {
      // Can mean "genuinely no working on-device recognizer on this
      // hardware" (that's what we saw in testing) rather than a one-off mic
      // hiccup. Re-verify against the device instead of just offering a
      // retry that would hit the exact same wall every time.
      checkOnDeviceAvailability(locale).then((result) => {
        if (result === 'available') showNoMatch(); // genuinely was transient
        else applyAvailability(result); // latch to the real, permanent cause
      });
    } else {
      // no-speech, network, aborted, busy, client, speech-timeout,
      // interrupted, bad-grammar, unknown — transient, gentle retry.
      showNoMatch();
    }
  });
  useSpeechRecognitionEvent('end', () => {
    logEvent('end (native)');
    setState((current) => (current === 'listening' || current === 'processing' ? 'idle' : current));
  });

  const start = useCallback(async () => {
    if (state !== 'idle' && state !== 'no-match') return;
    const granted = await ensureSpeechPermission();
    if (!granted) {
      setState('no-permission');
      return;
    }
    sessionStartedAt.current = Date.now();
    logEvent('start() called', { locale });
    setState('listening');
    startListening(locale);
  }, [state, locale, logEvent]);

  /** Interrupt listening immediately — e.g. the round ended some other way. */
  const cancel = useCallback(() => {
    if (noMatchTimer.current) clearTimeout(noMatchTimer.current);
    abortListening();
    setState((current) =>
      current === 'no-recognizer' || current === 'unavailable' || current === 'no-permission'
        ? current
        : 'idle',
    );
  }, []);

  return { state, start, cancel };
}
