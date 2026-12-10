import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ComponentProps } from 'react';

import { markMedicationTaken, toggleDailyTaskCompletion } from '@/db/mutations';
import type DailyTask from '@/db/models/DailyTask';
import type Medication from '@/db/models/Medication';
import {
  getSessionDatesForStreak,
  getTodaysCompletedSessions,
  getTodaysCorrectlyRecalledNames,
  observeActiveDailyTasks,
  observeActiveMedications,
} from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';
import { computeDayStreak, GAMES, type GameId } from '@/engine';
import { speak } from '@/voice';

/** Streak lookback window — generous, but bounded so the query stays cheap. */
const STREAK_LOOKBACK_DAYS = 30;
/** Elder Home's checklist shows only a few items at a time — CLAUDE.md keeps this screen light. */
const MAX_CHECKLIST_ITEMS = 3;

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const GAME_ICONS: Record<GameId, IoniconName> = {
  who_is_this: 'person-circle-outline',
  morning_path: 'sunny-outline',
  sound_match: 'volume-high-outline',
};

function useDayStreak(patientId: string | undefined): number {
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    getSessionDatesForStreak(patientId, STREAK_LOOKBACK_DAYS)
      .then((dayKeys) => {
        if (!cancelled) setStreak(computeDayStreak(dayKeys));
      })
      .catch((error) => {
        if (__DEV__) console.warn('[home] streak fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);
  return streak;
}

type PlayedToday = { played: boolean; recalledNames: string[] };

function usePlayedToday(patientId: string | undefined): PlayedToday {
  const [state, setState] = useState<PlayedToday>({ played: false, recalledNames: [] });
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    Promise.all([getTodaysCompletedSessions(patientId), getTodaysCorrectlyRecalledNames(patientId)])
      .then(([sessions, names]) => {
        if (!cancelled) setState({ played: sessions.length > 0, recalledNames: names });
      })
      .catch((error) => {
        if (__DEV__) console.warn('[home] played-today fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);
  return state;
}

function MedicationRow({ medication }: { medication: Medication }) {
  const [snoozed, setSnoozed] = useState(false);
  const takenToday = (() => {
    if (!medication.lastTakenAt) return false;
    const t = medication.lastTakenAt;
    const now = new Date();
    return (
      t.getFullYear() === now.getFullYear() &&
      t.getMonth() === now.getMonth() &&
      t.getDate() === now.getDate()
    );
  })();

  if (takenToday || snoozed) return null;

  return (
    <View style={styles.medicationRow}>
      <View style={styles.medicationInfo}>
        <Ionicons name="medical-outline" size={28} color={colors.clay} />
        <View>
          <Text style={styles.medicationName}>{medication.name}</Text>
          <Text style={styles.medicationNote}>{medication.dosageNote}</Text>
        </View>
      </View>
      <View style={styles.medicationActions}>
        <Pressable
          onPress={() => markMedicationTaken(medication.id)}
          style={[styles.medicationButton, styles.medicationButtonPrimary]}
          accessibilityRole="button"
          accessibilityLabel={`I took ${medication.name}`}
        >
          <Text style={styles.medicationButtonPrimaryText}>Taken</Text>
        </Pressable>
        <Pressable
          onPress={() => setSnoozed(true)}
          style={styles.medicationButton}
          accessibilityRole="button"
          accessibilityLabel="Remind me later"
        >
          <Text style={styles.medicationButtonText}>Remind me later</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TaskRow({ task }: { task: DailyTask }) {
  const doneToday = (() => {
    if (!task.lastCompletedAt) return false;
    const t = task.lastCompletedAt;
    const now = new Date();
    return (
      t.getFullYear() === now.getFullYear() &&
      t.getMonth() === now.getMonth() &&
      t.getDate() === now.getDate()
    );
  })();

  return (
    <Pressable
      onPress={() => toggleDailyTaskCompletion(task.id)}
      style={styles.taskRow}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: doneToday }}
      accessibilityLabel={task.label}
    >
      <Ionicons
        name={doneToday ? 'checkmark-circle' : 'ellipse-outline'}
        size={30}
        color={doneToday ? colors.steady : colors.inkMuted}
      />
      <Text style={styles.taskLabel}>{task.label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { patient } = usePatient();
  const streak = useDayStreak(patient?.id);
  const playedToday = usePlayedToday(patient?.id);

  const medications = useObservable<Medication[]>(
    () => (patient ? observeActiveMedications(patient.id) : null),
    [patient?.id],
    [],
  );
  const tasks = useObservable<DailyTask[]>(
    () => (patient ? observeActiveDailyTasks(patient.id) : null),
    [patient?.id],
    [],
  );

  // Speak the first still-due medication reminder once per Home visit — never
  // silent, per CLAUDE.md's voice + visual pairing rule.
  useEffect(() => {
    if (medications.length > 0) {
      speak(`Reminder: it's time for ${medications[0].name}.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id, medications.length > 0]);

  const openGame = (id: string, title: string) => {
    speak(title);
    router.push({ pathname: '/games/[gameId]', params: { gameId: id } });
  };

  const greetingName = patient?.fullName ?? '';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.greeting}>{greetingName ? `Hello, ${greetingName}` : 'Hello'}</Text>

      {streak > 0 && (
        <View style={styles.streakCard}>
          <Ionicons name="flame" size={28} color={colors.clay} />
          <Text style={styles.streakText}>
            {streak} {streak === 1 ? 'day' : 'days'} in a row — well done!
          </Text>
        </View>
      )}

      {playedToday.played && (
        <View style={styles.playedCard}>
          <Ionicons name="star" size={26} color={colors.steady} />
          <Text style={styles.playedText}>
            {playedToday.recalledNames.length > 0
              ? `You played today and remembered ${playedToday.recalledNames.join(', ')}!`
              : 'You played today — nice work!'}
          </Text>
        </View>
      )}

      {medications.length > 0 && (
        <View style={styles.section}>
          {medications.map((m) => (
            <MedicationRow key={m.id} medication={m} />
          ))}
        </View>
      )}

      {tasks.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Today</Text>
          {tasks.slice(0, MAX_CHECKLIST_ITEMS).map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </View>
      )}

      <Text style={styles.heading}>What would you like to play?</Text>

      <View style={styles.list}>
        {GAMES.map((game) => (
          <Pressable
            key={game.id}
            onPress={() => openGame(game.id, game.title)}
            accessibilityRole="button"
            accessibilityLabel={`${game.title}. ${game.blurb}`}
            style={styles.card}
          >
            <Ionicons name={GAME_ICONS[game.id]} size={40} color={colors.clay} />
            <View style={styles.cardTextGroup}>
              <Text style={styles.cardTitle}>{game.title}</Text>
              <Text style={styles.cardBlurb}>{game.blurb}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: touchTarget.spacing,
    gap: touchTarget.spacing * 1.25,
  },
  greeting: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: touchTarget.spacing,
    borderRadius: 20,
    backgroundColor: colors.attentionBg,
  },
  streakText: {
    flex: 1,
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.body,
    color: colors.ink,
  },
  playedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: touchTarget.spacing,
    borderRadius: 20,
    backgroundColor: colors.steadyBg,
  },
  playedText: {
    flex: 1,
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.ink,
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.slate,
  },
  medicationRow: {
    gap: 12,
    padding: touchTarget.spacing,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  medicationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  medicationName: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.body,
    color: colors.ink,
  },
  medicationNote: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
  },
  medicationActions: {
    flexDirection: 'row',
    gap: 12,
  },
  medicationButton: {
    flex: 1,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.background,
  },
  medicationButtonPrimary: {
    backgroundColor: colors.slate,
    borderColor: colors.slate,
  },
  medicationButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
  medicationButtonPrimaryText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.body,
    color: colors.surface,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: touchTarget.minimum,
    padding: touchTarget.spacing * 0.75,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  taskLabel: {
    flex: 1,
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.ink,
  },
  heading: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
  },
  list: {
    gap: touchTarget.spacing,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: touchTarget.comfortable * 1.4,
    padding: touchTarget.spacing * 1.25,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  cardTextGroup: {
    flex: 1,
    gap: 8,
  },
  cardTitle: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.ink,
  },
  cardBlurb: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
  },
});
