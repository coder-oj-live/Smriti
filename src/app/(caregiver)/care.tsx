import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  createDailyTask,
  createMedication,
  deleteDailyTask,
  deleteMedication,
  updateDailyTask,
  updateMedication,
} from '@/db/mutations';
import type DailyTask from '@/db/models/DailyTask';
import type Medication from '@/db/models/Medication';
import { observeAllDailyTasks, observeAllMedications } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';
import { resyncAllReminders } from '@/notifications';

const TIME_CHIPS: { label: string; value: string }[] = [
  { label: 'Morning', value: '08:00' },
  { label: 'Afternoon', value: '13:00' },
  { label: 'Evening', value: '18:00' },
  { label: 'Night', value: '21:00' },
];

function formatTime(value: string): string {
  const chip = TIME_CHIPS.find((c) => c.value === value);
  return chip ? `${chip.label} (${value})` : value;
}

async function resync(patientId: string | undefined) {
  if (!patientId) return;
  try {
    await resyncAllReminders(patientId);
  } catch (error) {
    if (__DEV__) console.warn('[care] reminder resync failed', error);
  }
}

// --- Medications --------------------------------------------------------------

function AddMedicationForm({ patientId, onAdded }: { patientId: string; onAdded: () => void }) {
  const [name, setName] = useState('');
  const [dosageNote, setDosageNote] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<string | null>(null);

  const canSave = name.trim().length > 0 && dosageNote.trim().length > 0 && !!timeOfDay;

  const save = async () => {
    if (!canSave || !timeOfDay) return;
    await createMedication({ patientId, name: name.trim(), dosageNote: dosageNote.trim(), timeOfDay });
    setName('');
    setDosageNote('');
    setTimeOfDay(null);
    onAdded();
  };

  return (
    <View style={styles.form}>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Medicine name"
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      <TextInput
        value={dosageNote}
        onChangeText={setDosageNote}
        placeholder="Dosage, e.g. 1 tablet"
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      <View style={styles.chipRow}>
        {TIME_CHIPS.map((chip) => {
          const selected = timeOfDay === chip.value;
          return (
            <Pressable
              key={chip.value}
              onPress={() => setTimeOfDay(chip.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{chip.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={save}
        disabled={!canSave}
        style={[styles.addButton, !canSave && styles.addButtonDisabled]}
      >
        <Text style={styles.addButtonText}>+ Add medicine</Text>
      </Pressable>
    </View>
  );
}

function MedicationRow({ medication, onChanged }: { medication: Medication; onChanged: () => void }) {
  const toggleActive = async () => {
    await updateMedication(medication.id, { active: !medication.active });
    onChanged();
  };
  const remove = () => {
    Alert.alert('Remove this medicine?', `Removes "${medication.name}" and its reminder.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteMedication(medication.id);
          onChanged();
        },
      },
    ]);
  };

  return (
    <View style={[styles.row, !medication.active && styles.rowInactive]}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{medication.name}</Text>
        <Text style={styles.rowSubtitle}>
          {medication.dosageNote} · {formatTime(medication.timeOfDay)}
        </Text>
      </View>
      <Pressable onPress={toggleActive} style={styles.rowAction}>
        <Text style={styles.rowActionText}>{medication.active ? 'Pause' : 'Resume'}</Text>
      </Pressable>
      <Pressable onPress={remove} style={styles.rowAction}>
        <Text style={styles.rowActionText}>Remove</Text>
      </Pressable>
    </View>
  );
}

// --- Daily tasks ----------------------------------------------------------------

function AddTaskForm({ patientId, onAdded }: { patientId: string; onAdded: () => void }) {
  const [label, setLabel] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<string | null>(null);

  const canSave = label.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    await createDailyTask({ patientId, label: label.trim(), timeOfDay });
    setLabel('');
    setTimeOfDay(null);
    onAdded();
  };

  return (
    <View style={styles.form}>
      <TextInput
        value={label}
        onChangeText={setLabel}
        placeholder='Task, e.g. "Drink water"'
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      <Text style={styles.hint}>Time is optional for tasks.</Text>
      <View style={styles.chipRow}>
        {TIME_CHIPS.map((chip) => {
          const selected = timeOfDay === chip.value;
          return (
            <Pressable
              key={chip.value}
              onPress={() => setTimeOfDay(selected ? null : chip.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{chip.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={save}
        disabled={!canSave}
        style={[styles.addButton, !canSave && styles.addButtonDisabled]}
      >
        <Text style={styles.addButtonText}>+ Add task</Text>
      </Pressable>
    </View>
  );
}

function TaskRow({ task, onChanged }: { task: DailyTask; onChanged: () => void }) {
  const toggleActive = async () => {
    await updateDailyTask(task.id, { active: !task.active });
    onChanged();
  };
  const remove = () => {
    Alert.alert('Remove this task?', `Removes "${task.label}" from the checklist.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteDailyTask(task.id);
          onChanged();
        },
      },
    ]);
  };

  return (
    <View style={[styles.row, !task.active && styles.rowInactive]}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{task.label}</Text>
        {task.timeOfDay ? <Text style={styles.rowSubtitle}>{formatTime(task.timeOfDay)}</Text> : null}
      </View>
      <Pressable onPress={toggleActive} style={styles.rowAction}>
        <Text style={styles.rowActionText}>{task.active ? 'Pause' : 'Resume'}</Text>
      </Pressable>
      <Pressable onPress={remove} style={styles.rowAction}>
        <Text style={styles.rowActionText}>Remove</Text>
      </Pressable>
    </View>
  );
}

export default function CareScreen() {
  const { patient } = usePatient();

  const medications = useObservable<Medication[]>(
    () => (patient ? observeAllMedications(patient.id) : null),
    [patient?.id],
    [],
  );
  const tasks = useObservable<DailyTask[]>(
    () => (patient ? observeAllDailyTasks(patient.id) : null),
    [patient?.id],
    [],
  );

  // Reminders are (re)synced whenever the underlying lists change — covers
  // add/edit/pause/resume/remove without threading a callback through every
  // mutation.
  useEffect(() => {
    resync(patient?.id);
  }, [patient?.id, medications, tasks]);

  const noop = () => {}; // mutations write to WatermelonDB; observeAll* pick the change up reactively

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.headline}>Care</Text>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Medications</Text>
          {medications.map((m) => (
            <MedicationRow key={m.id} medication={m} onChanged={noop} />
          ))}
          {patient && <AddMedicationForm patientId={patient.id} onAdded={noop} />}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Daily tasks</Text>
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} onChanged={noop} />
          ))}
          {patient && <AddTaskForm patientId={patient.id} onAdded={noop} />}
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
  headline: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline,
    color: colors.ink,
  },
  section: {
    gap: touchTarget.spacing,
  },
  sectionLabel: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.label,
    color: colors.slate,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: touchTarget.spacing,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  rowInactive: {
    opacity: 0.5,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.ink,
  },
  rowSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  rowAction: {
    minHeight: touchTarget.minimum,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  rowActionText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.slate,
  },
  form: {
    gap: 8,
    padding: touchTarget.spacing,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
  },
  input: {
    minHeight: touchTarget.minimum,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.background,
    paddingHorizontal: touchTarget.spacing,
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.ink,
  },
  hint: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: touchTarget.minimum,
    paddingHorizontal: touchTarget.spacing,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.background,
  },
  chipSelected: {
    backgroundColor: colors.slate,
  },
  chipText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.slate,
  },
  chipTextSelected: {
    color: colors.surface,
  },
  addButton: {
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.slate,
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.surface,
  },
});
