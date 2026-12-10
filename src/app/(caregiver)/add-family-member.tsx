import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createFamilyEntity } from '@/db/mutations';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';
import { persistLocalMedia } from '@/media';

type Step = 1 | 2 | 3;

const RELATIONSHIPS = ['Daughter', 'Son', 'Grandson', 'Granddaughter', 'Neighbour', 'Friend', 'Other'];

export default function AddFamilyMemberScreen() {
  const router = useRouter();
  const { patient } = usePatient();

  const [step, setStep] = useState<Step>(1);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState<string | null>(null);
  const [customRelationship, setCustomRelationship] = useState('');
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const player = useAudioPlayer(null);

  useEffect(() => {
    if (recordedUri) player.replace(recordedUri);
  }, [recordedUri, player]);

  const effectiveRelationship =
    relationship === 'Other' ? customRelationship.trim() : (relationship ?? '');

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

  const toggleRecording = async () => {
    setNotice(null);
    if (recorderState.isRecording) {
      await recorder.stop();
      setRecordedUri(recorder.uri);
      return;
    }
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setNotice('Microphone access is off — you can skip the voice note.');
      return;
    }
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const reRecord = () => {
    setRecordedUri(null);
  };

  const finish = async () => {
    if (!patient || !photoUri || saving) return;
    setSaving(true);
    try {
      const stamp = Date.now();
      const persistedPhotoUri = await persistLocalMedia(photoUri, `photo-${stamp}.jpg`);
      const persistedAudioUri = recordedUri
        ? await persistLocalMedia(recordedUri, `voice-${stamp}.m4a`)
        : null;
      await createFamilyEntity({
        patientId: patient.id,
        entityName: name.trim(),
        relationshipLabel: effectiveRelationship,
        photoUri: persistedPhotoUri,
        audioNoteUri: persistedAudioUri,
      });
      router.replace('/family');
    } catch (error) {
      if (__DEV__) console.warn('[add-family-member] save failed', error);
      setNotice("Couldn't save right now — please try again.");
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.dots}>
          {[1, 2, 3].map((n) => (
            <View key={n} style={[styles.dot, n <= step ? styles.dotOn : styles.dotOff]} />
          ))}
        </View>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          style={styles.cancel}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>Add a photo</Text>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.preview} />
            ) : (
              <View style={styles.previewPlaceholder} />
            )}
            <Pressable style={styles.bigButton} onPress={() => pickPhoto('camera')}>
              <Text style={styles.bigButtonText}>Take Photo</Text>
            </Pressable>
            <Pressable style={styles.bigButtonSecondary} onPress={() => pickPhoto('gallery')}>
              <Text style={styles.bigButtonSecondaryText}>Choose from Gallery</Text>
            </Pressable>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>Name & relationship</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Their name"
              placeholderTextColor={colors.inkMuted}
              autoFocus
              style={styles.input}
            />
            <View style={styles.chipRow}>
              {RELATIONSHIPS.map((option) => {
                const selected = relationship === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setRelationship(option)}
                    style={[styles.chip, selected && styles.chipSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {relationship === 'Other' && (
              <TextInput
                value={customRelationship}
                onChangeText={setCustomRelationship}
                placeholder="Their relationship to the patient"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
              />
            )}
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>Voice note (optional)</Text>
            <Text style={styles.stepSubtitle}>
              A short recording — a hello, or how they'd introduce themselves.
            </Text>
            <Pressable
              style={[styles.bigButton, recorderState.isRecording && styles.bigButtonRecording]}
              onPress={toggleRecording}
            >
              <Text style={styles.bigButtonText}>
                {recorderState.isRecording ? 'Stop Recording' : recordedUri ? 'Record Again' : 'Record a Voice Note'}
              </Text>
            </Pressable>
            {recordedUri && !recorderState.isRecording && (
              <View style={styles.playbackRow}>
                <Pressable style={styles.bigButtonSecondary} onPress={() => player.play()}>
                  <Text style={styles.bigButtonSecondaryText}>Play</Text>
                </Pressable>
                <Pressable style={styles.bigButtonSecondary} onPress={reRecord}>
                  <Text style={styles.bigButtonSecondaryText}>Clear</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {notice && <Text style={styles.notice}>{notice}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        {step > 1 && (
          <Pressable
            style={styles.footerButtonSecondary}
            onPress={() => setStep((s) => (s - 1) as Step)}
          >
            <Text style={styles.footerButtonSecondaryText}>Back</Text>
          </Pressable>
        )}
        {step < 3 && (
          <Pressable
            style={[styles.footerButton, !canProceed(step, photoUri, name, effectiveRelationship) && styles.footerButtonDisabled]}
            disabled={!canProceed(step, photoUri, name, effectiveRelationship)}
            onPress={() => setStep((s) => (s + 1) as Step)}
          >
            <Text style={styles.footerButtonText}>Next</Text>
          </Pressable>
        )}
        {step === 3 && (
          <Pressable
            style={[styles.footerButton, saving && styles.footerButtonDisabled]}
            disabled={saving}
            onPress={finish}
          >
            <Text style={styles.footerButtonText}>
              {saving ? 'Saving…' : recordedUri ? 'Save' : 'Skip & Save'}
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function canProceed(
  step: Step,
  photoUri: string | null,
  name: string,
  relationship: string,
): boolean {
  if (step === 1) return !!photoUri;
  if (step === 2) return name.trim().length > 0 && relationship.length > 0;
  return true;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: touchTarget.spacing,
    paddingTop: touchTarget.spacing,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotOn: {
    backgroundColor: colors.slate,
  },
  dotOff: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.slate,
  },
  cancel: {
    minHeight: touchTarget.minimum,
    justifyContent: 'center',
  },
  cancelText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.slate,
  },
  content: {
    padding: touchTarget.spacing,
    gap: touchTarget.spacing,
  },
  stepBody: {
    gap: touchTarget.spacing,
  },
  stepTitle: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.headline,
    color: colors.ink,
  },
  stepSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.inkMuted,
  },
  preview: {
    width: 120,
    height: 120,
    borderRadius: 16,
    alignSelf: 'center',
    backgroundColor: colors.surface,
  },
  previewPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 16,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.slate,
    borderStyle: 'dashed',
  },
  input: {
    minHeight: touchTarget.minimum,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
    paddingHorizontal: touchTarget.spacing,
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.body,
    color: colors.ink,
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
  bigButton: {
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.slate,
  },
  bigButtonRecording: {
    backgroundColor: colors.clay,
  },
  bigButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.surface,
  },
  bigButtonSecondary: {
    flex: 1,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  bigButtonSecondaryText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.slate,
  },
  playbackRow: {
    flexDirection: 'row',
    gap: touchTarget.spacing,
  },
  notice: {
    fontFamily: typography.fontFamily,
    fontSize: typography.caregiver.label,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: touchTarget.spacing,
    padding: touchTarget.spacing,
  },
  footerButton: {
    flex: 1,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.slate,
  },
  footerButtonDisabled: {
    opacity: 0.5,
  },
  footerButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.surface,
  },
  footerButtonSecondary: {
    flex: 1,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  footerButtonSecondaryText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.caregiver.body,
    color: colors.slate,
  },
});
