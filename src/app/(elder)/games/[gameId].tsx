import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { usePatient } from '@/db/usePatient';
import { GameSummary } from '@/design/game';
import { colors } from '@/design/tokens';
import { isGameId, persistGameSession, useStartingDifficulty, type GameResult } from '@/engine';
import { GAME_COMPONENTS } from '@/games/registry';
import { GameUnavailable } from '@/games/GameUnavailable';

export default function GameRoute() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const router = useRouter();
  const { patient, loading } = usePatient();
  const [result, setResult] = useState<GameResult | null>(null);
  const [runKey, setRunKey] = useState(0);
  // One start time per run; a new run gets a fresh one.
  const startedAtRef = useRef(new Date());

  // Hooks must run unconditionally — isGameId narrows below, so fall back to
  // 'who_is_this' as a harmless placeholder key when the param is invalid; the
  // invalid-param redirect fires before this value is ever used. runKey forces
  // a re-read after "Play again" persists the session that just finished.
  const difficultyLevel = useStartingDifficulty(
    patient?.id ?? '',
    isGameId(gameId) ? gameId : 'who_is_this',
    runKey,
  );

  const goToPicker = useCallback(() => router.replace('/home'), [router]);

  const handleComplete = useCallback(
    (r: GameResult) => {
      if (patient) {
        persistGameSession(r, patient.id).catch((error) => {
          if (__DEV__) console.warn('[game] failed to persist session', error);
        });
      }
      setResult(r);
    },
    [patient],
  );

  const playAgain = useCallback(() => {
    startedAtRef.current = new Date();
    setResult(null);
    setRunKey((k) => k + 1);
  }, []);

  if (!isGameId(gameId)) return <Redirect href="/home" />;
  if (loading) return <View style={styles.fill} />;
  if (!patient) {
    return (
      <GameUnavailable
        message="We couldn't find a profile on this device yet."
        onDone={goToPicker}
      />
    );
  }

  if (result) {
    return (
      <GameSummary result={result} onPlayAgain={playAgain} onDone={goToPicker} />
    );
  }

  const GameComponent = GAME_COMPONENTS[gameId];
  return (
    <GameComponent
      key={runKey}
      patientId={patient.id}
      preferredLanguage={patient.preferredLanguage}
      difficultyLevel={difficultyLevel}
      startedAt={startedAtRef.current}
      onComplete={handleComplete}
      onQuit={goToPicker}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
