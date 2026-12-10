import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getActiveDailyTasks,
  getActiveMedications,
  getLastAppearanceByEntity,
  getSessionCountSinceDays,
  observeFamilyEntities,
} from '@/db/queries';
import type FamilyEntity from '@/db/models/FamilyEntity';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { CheckInBanner, PatientHeader, StatCard } from '@/design/dashboard';
import { colors, touchTarget, typography } from '@/design/tokens';
import { getCaregiverSummary, type CaregiverSummary } from '@/summaries';

/** How many days without appearing in a round before the check-in banner shows. */
const CHECK_IN_THRESHOLD_DAYS = 3;
/** The rolling window behind the "sessions this week" stat. */
const WEEK_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SOURCE_LABEL: Record<CaregiverSummary['source'], string> = {
  gemini: 'Summary via Gemini',
  groq: 'Summary via Groq',
  local: 'Summary generated on this device',
};

type SummaryState =
  | { status: 'loading' }
  | { status: 'ready'; summary: CaregiverSummary }
  | { status: 'error' };

function useSummary(patientId: string | undefined, firstName: string | undefined): SummaryState {
  const [state, setState] = useState<SummaryState>({ status: 'loading' });

  useEffect(() => {
    if (!patientId || !firstName) return;
    let cancelled = false;
    setState({ status: 'loading' });
    getCaregiverSummary(patientId, firstName)
      .then((summary) => {
        if (!cancelled) setState({ status: 'ready', summary });
      })
      .catch((error) => {
        if (__DEV__) console.warn('[overview] summary failed unexpectedly', error);
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [patientId, firstName]);

  return state;
}

function useSessionsThisWeek(patientId: string | undefined): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    getSessionCountSinceDays(patientId, WEEK_DAYS)
      .then((n) => {
        if (!cancelled) setCount(n);
      })
      .catch((error) => {
        if (__DEV__) console.warn('[overview] session count fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);
  return count;
}

/** Names of family members who haven't appeared in a round in 3+ days. */
function useOverdueCheckIns(patientId: string | undefined, entities: FamilyEntity[]): string[] {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    if (!patientId || entities.length === 0) {
      setNames([]);
      return;
    }
    let cancelled = false;
    getLastAppearanceByEntity(patientId)
      .then((lastByEntity) => {
        if (cancelled) return;
        const threshold = Date.now() - CHECK_IN_THRESHOLD_DAYS * MS_PER_DAY;
        const overdue = entities
          .filter((e) => {
            const last = lastByEntity[e.id];
            return !last || last.getTime() < threshold;
          })
          .map((e) => e.entityName);
        setNames(overdue);
      })
      .catch((error) => {
        if (__DEV__) console.warn('[overview] check-in fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId, entities]);

  return names;
}

type CareStats = { medsToday: number; tasksDone: number; tasksTotal: number };

function useCareStats(patientId: string | undefined): CareStats {
  const [stats, setStats] = useState<CareStats>({ medsToday: 0, tasksDone: 0, tasksTotal: 0 });

  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    Promise.all([getActiveMedications(patientId), getActiveDailyTasks(patientId)])
      .then(([meds, tasks]) => {
        if (cancelled) return;
        const doneToday = tasks.filter((t) => t.lastCompletedAt && isToday(t.lastCompletedAt)).length;
        setStats({ medsToday: meds.length, tasksDone: doneToday, tasksTotal: tasks.length });
      })
      .catch((error) => {
        if (__DEV__) console.warn('[overview] care stats fetch failed', error);
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  return stats;
}

function isToday(date: Date, now: Date = new Date()): boolean {
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export default function CaregiverOverviewScreen() {
  const { patient } = usePatient();
  const firstName = patient?.fullName.split(' ')[0];
  const summaryState = useSummary(patient?.id, firstName);
  const sessionsThisWeek = useSessionsThisWeek(patient?.id);
  const careStats = useCareStats(patient?.id);

  const entities = useObservable<FamilyEntity[]>(
    () => (patient ? observeFamilyEntities(patient.id) : null),
    [patient?.id],
    [],
  );
  const overdueNames = useOverdueCheckIns(patient?.id, entities);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {patient && <PatientHeader name={patient.fullName} photoUri={patient.photoUri} />}

        <CheckInBanner names={overdueNames} days={CHECK_IN_THRESHOLD_DAYS} />

        <View style={styles.card}>
          <View style={styles.overviewHeader}>
            <Text style={styles.cardLabel}>This week</Text>
            <Text style={styles.statNumber}>
              {sessionsThisWeek === null ? '—' : sessionsThisWeek}
              <Text style={styles.statNumberUnit}> sessions</Text>
            </Text>
          </View>
          {summaryState.status === 'loading' && (
            <Text style={styles.summaryText}>Reading recent activity…</Text>
          )}
          {summaryState.status === 'error' && (
            <Text style={styles.summaryText}>Couldn't prepare a summary right now.</Text>
          )}
          {summaryState.status === 'ready' && (
            <>
              <Text style={styles.summaryText}>{summaryState.summary.text}</Text>
              <Text style={styles.sourceTag}>{SOURCE_LABEL[summaryState.summary.source]}</Text>
            </>
          )}
        </View>

        <View style={styles.statRow}>
          <StatCard
            label="Medicines"
            value={String(careStats.medsToday)}
            sublabel={careStats.medsToday === 1 ? 'reminder today' : 'reminders today'}
          />
          <StatCard
            label="Daily tasks"
            value={`${careStats.tasksDone} of ${careStats.tasksTotal}`}
            sublabel="done today"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: touchTarget.spacing,
    gap: touchTarget.spacing * 1.5,
  },
  card: {
    gap: 8,
    padding: touchTarget.spacing,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  statNumber: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline,
    color: colors.steady,
  },
  statNumberUnit: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  cardLabel: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.label,
    color: colors.slate,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.ink,
    lineHeight: typography.caregiver.body * 1.4,
  },
  sourceTag: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  statRow: {
    flexDirection: 'row',
    gap: touchTarget.spacing,
  },
});
