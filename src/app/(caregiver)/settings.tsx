import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FamilyPhoto } from '@/components/family-photo';
import type CaregiverProfile from '@/db/models/CaregiverProfile';
import type PatientProfile from '@/db/models/PatientProfile';
import {
  createCaregiver,
  deleteCaregiver,
  resetFamilyData,
  updateCaregiverCallOrder,
  updatePatientLanguage,
  updatePatientName,
  updatePatientPhoto,
} from '@/db/mutations';
import { observeAllCaregivers } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';
import { persistLocalMedia } from '@/media';
import { toLanguageDisplayName, setPreferredLanguage } from '@/voice';

const LANGUAGE_OPTIONS = ['as', 'hi', 'bn', 'en'];

/**
 * Editing patient_profiles.full_name / photo_uri. There was no path to this
 * before — resetFamilyData() deliberately leaves patient_profiles alone
 * (see its doc comment), so a stale or wrong seed name had nowhere to go.
 * Photo picking reuses add-family-member.tsx's exact pattern: pick via
 * expo-image-picker, persist into app-owned storage via persistLocalMedia
 * before writing the uri (the picker's own uri can be a transient cache
 * path that isn't guaranteed to survive).
 */
function PatientProfileSection({ patient }: { patient: PatientProfile }) {
  const [name, setName] = useState(patient.fullName);
  const [photoUri, setPhotoUri] = useState<string | null>(patient.photoUri ?? null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    setNotice(null);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setNotice(
        source === 'camera'
          ? 'Camera access is off — you can choose from the gallery instead.'
          : 'Photo access is off — you can take a photo instead.',
      );
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: 'images',
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const trimmed = name.trim();
      if (trimmed.length > 0 && trimmed !== patient.fullName) {
        await updatePatientName(patient.id, trimmed);
      }
      if (photoUri && photoUri !== patient.photoUri) {
        const persisted = await persistLocalMedia(photoUri, `patient-photo-${Date.now()}.jpg`);
        await updatePatientPhoto(patient.id, persisted);
        setPhotoUri(persisted);
      }
      setNotice('Saved.');
    } catch (error) {
      if (__DEV__) console.warn('[settings] patient profile save failed', error);
      setNotice("Couldn't save right now — please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.photoRow}>
        <FamilyPhoto uri={photoUri} name={name || patient.fullName} size={72} />
        <View style={styles.photoButtons}>
          <Pressable style={styles.photoButton} onPress={() => pickPhoto('camera')}>
            <Text style={styles.photoButtonText}>Take Photo</Text>
          </Pressable>
          <Pressable style={styles.photoButton} onPress={() => pickPhoto('gallery')}>
            <Text style={styles.photoButtonText}>Choose from Gallery</Text>
          </Pressable>
        </View>
      </View>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Patient's name"
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      {notice && <Text style={styles.hint}>{notice}</Text>}
      <Pressable
        onPress={save}
        disabled={saving}
        style={[styles.addButton, saving && styles.addButtonDisabled]}
      >
        <Text style={styles.addButtonText}>{saving ? 'Saving…' : 'Save changes'}</Text>
      </Pressable>
    </View>
  );
}

function AddCaregiverForm({ patientId, onAdded }: { patientId: string; onAdded: () => void }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');

  const canSave = fullName.trim().length > 0 && phone.trim().length > 0 && relationship.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    await createCaregiver({
      patientId,
      fullName: fullName.trim(),
      phone: phone.trim(),
      relationship: relationship.trim(),
    });
    setFullName('');
    setPhone('');
    setRelationship('');
    onAdded();
  };

  return (
    <View style={styles.form}>
      <TextInput
        value={fullName}
        onChangeText={setFullName}
        placeholder="Name"
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      <TextInput
        value={phone}
        onChangeText={setPhone}
        placeholder="Phone number"
        placeholderTextColor={colors.inkMuted}
        keyboardType="phone-pad"
        style={styles.input}
      />
      <TextInput
        value={relationship}
        onChangeText={setRelationship}
        placeholder="Relationship, e.g. Daughter"
        placeholderTextColor={colors.inkMuted}
        style={styles.input}
      />
      <Pressable
        onPress={save}
        disabled={!canSave}
        style={[styles.addButton, !canSave && styles.addButtonDisabled]}
      >
        <Text style={styles.addButtonText}>+ Add contact</Text>
      </Pressable>
    </View>
  );
}

function CaregiverRow({
  caregiver,
  enabledOrdered,
  onChanged,
}: {
  caregiver: CaregiverProfile;
  /** Every caregiver currently shown on the elder Call tab, in call order. */
  enabledOrdered: CaregiverProfile[];
  onChanged: () => void;
}) {
  const onCallTab = caregiver.callOrder != null;
  const index = enabledOrdered.findIndex((c) => c.id === caregiver.id);
  const isFirst = index === 0;
  const isLast = index === enabledOrdered.length - 1;

  const toggle = async () => {
    if (onCallTab) {
      await updateCaregiverCallOrder(caregiver.id, null);
    } else {
      await updateCaregiverCallOrder(caregiver.id, enabledOrdered.length);
    }
    onChanged();
  };

  const swapWith = async (otherIndex: number) => {
    const other = enabledOrdered[otherIndex];
    if (!other) return;
    await Promise.all([
      updateCaregiverCallOrder(caregiver.id, other.callOrder ?? otherIndex),
      updateCaregiverCallOrder(other.id, caregiver.callOrder ?? index),
    ]);
    onChanged();
  };

  const remove = () => {
    Alert.alert('Remove this contact?', `Removes "${caregiver.fullName}" entirely, including from the Call tab.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteCaregiver(caregiver.id);
          onChanged();
        },
      },
    ]);
  };

  return (
    <View style={styles.row}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{caregiver.fullName}</Text>
        <Text style={styles.rowSubtitle}>{caregiver.relationship}</Text>
      </View>

      {onCallTab && (
        <View style={styles.orderButtons}>
          <Pressable
            onPress={() => swapWith(index - 1)}
            disabled={isFirst}
            style={[styles.orderButton, isFirst && styles.orderButtonDisabled]}
            accessibilityLabel={`Move ${caregiver.fullName} earlier in the call order`}
          >
            <Text style={styles.orderButtonText}>↑</Text>
          </Pressable>
          <Pressable
            onPress={() => swapWith(index + 1)}
            disabled={isLast}
            style={[styles.orderButton, isLast && styles.orderButtonDisabled]}
            accessibilityLabel={`Move ${caregiver.fullName} later in the call order`}
          >
            <Text style={styles.orderButtonText}>↓</Text>
          </Pressable>
        </View>
      )}

      <Pressable onPress={toggle} style={[styles.toggle, onCallTab && styles.toggleOn]}>
        <Text style={[styles.toggleText, onCallTab && styles.toggleTextOn]}>
          {onCallTab ? 'On Call tab' : 'Add to Call tab'}
        </Text>
      </Pressable>
      <Pressable onPress={remove} style={styles.rowAction}>
        <Text style={styles.rowActionText}>Remove</Text>
      </Pressable>
    </View>
  );
}

export default function CaregiverSettingsScreen() {
  const { patient } = usePatient();
  const [language, setLanguage] = useState<string | null>(null);

  const caregivers = useObservable<CaregiverProfile[]>(
    () => (patient ? observeAllCaregivers(patient.id) : null),
    [patient?.id],
    [],
  );
  const enabledOrdered = [...caregivers]
    .filter((c) => c.callOrder != null)
    .sort((a, b) => (a.callOrder ?? 0) - (b.callOrder ?? 0));

  const activeLanguage = language ?? patient?.preferredLanguage ?? 'en';

  const chooseLanguage = async (code: string) => {
    if (!patient) return;
    setLanguage(code);
    setPreferredLanguage(code);
    await updatePatientLanguage(patient.id, code);
  };

  const noop = () => {};

  const confirmReset = () => {
    if (!patient) return;
    Alert.alert(
      'Reset seed data?',
      'Removes demo family members, game sessions, and recall history from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            const summary = await resetFamilyData(patient.id);
            if (__DEV__) console.log('[settings] reset seed data', summary);
            Alert.alert('Done', 'Demo data cleared. Add real family members from the Family tab.');
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.headline}>Settings</Text>

        {patient && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Patient profile</Text>
            <PatientProfileSection key={patient.id} patient={patient} />
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Call tab contacts</Text>
          <Text style={styles.hint}>
            Choose who appears on the elder Call tab, and in what order. The top contact is shown
            first.
          </Text>
          {caregivers.map((c) => (
            <CaregiverRow key={c.id} caregiver={c} enabledOrdered={enabledOrdered} onChanged={noop} />
          ))}
          {patient && <AddCaregiverForm patientId={patient.id} onAdded={noop} />}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Spoken language</Text>
          <View style={styles.chipRow}>
            {LANGUAGE_OPTIONS.map((code) => {
              const selected = activeLanguage === code;
              return (
                <Pressable
                  key={code}
                  onPress={() => chooseLanguage(code)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {toLanguageDisplayName(code)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {__DEV__ && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Developer</Text>
            <Pressable onPress={confirmReset} style={styles.resetButton}>
              <Text style={styles.resetButtonText}>Reset seed data</Text>
            </Pressable>
          </View>
        )}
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
  hint: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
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
  orderButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  orderButton: {
    minWidth: touchTarget.minimum * 0.7,
    minHeight: touchTarget.minimum * 0.7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.slate,
  },
  orderButtonDisabled: {
    opacity: 0.3,
  },
  orderButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.slate,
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
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touchTarget.spacing,
  },
  photoButtons: {
    flex: 1,
    gap: 8,
  },
  photoButton: {
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.background,
  },
  photoButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.slate,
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
  toggle: {
    minHeight: touchTarget.minimum,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.background,
  },
  toggleOn: {
    backgroundColor: colors.steadyBg,
    borderColor: colors.steady,
  },
  toggleText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.slate,
  },
  toggleTextOn: {
    color: colors.steady,
    fontFamily: typography.fontFamilyBold,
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
    backgroundColor: colors.surface,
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
  resetButton: {
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.attention,
    backgroundColor: colors.attentionBg,
  },
  resetButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.attention,
  },
});
