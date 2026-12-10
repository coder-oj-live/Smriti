import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type CaregiverProfile from '@/db/models/CaregiverProfile';
import { observeCallContacts } from '@/db/queries';
import { useObservable } from '@/db/useObservable';
import { usePatient } from '@/db/usePatient';
import { colors, touchTarget, typography } from '@/design/tokens';

async function placeCall(contact: CaregiverProfile) {
  const url = `tel:${contact.phone}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert('Can\'t place a call', 'This device can\'t make phone calls right now.');
      return;
    }
    await Linking.openURL(url);
  } catch (error) {
    if (__DEV__) console.warn('[call] openURL failed', error);
    Alert.alert('Can\'t place a call', 'Please try again in a moment.');
  }
}

/** Emergency contacts — one large "Call [Name]" button, paging for the rest. */
export default function CallScreen() {
  const { patient } = usePatient();
  const contacts = useObservable<CaregiverProfile[]>(
    () => (patient ? observeCallContacts(patient.id) : null),
    [patient?.id],
    [],
  );
  const [index, setIndex] = useState(0);

  if (contacts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Call</Text>
        <Text style={styles.empty}>No call contacts have been set up yet.</Text>
      </View>
    );
  }

  const clampedIndex = Math.min(index, contacts.length - 1);
  const contact = contacts[clampedIndex];

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Call</Text>

      <View style={styles.contactCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={56} color={colors.surface} />
        </View>
        <Text style={styles.name}>{contact.fullName}</Text>
        <Text style={styles.relationship}>{contact.relationship}</Text>

        <Pressable
          onPress={() => placeCall(contact)}
          style={styles.callButton}
          accessibilityRole="button"
          accessibilityLabel={`Call ${contact.fullName}`}
        >
          <Ionicons name="call" size={32} color={colors.surface} />
          <Text style={styles.callButtonText}>Call {contact.fullName}</Text>
        </Pressable>
      </View>

      {contacts.length > 1 && (
        <View style={styles.pager}>
          <Pressable
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={clampedIndex === 0}
            style={[styles.pagerButton, clampedIndex === 0 && styles.pagerButtonDisabled]}
            accessibilityLabel="Previous contact"
          >
            <Ionicons name="chevron-back" size={28} color={colors.slate} />
          </Pressable>
          <Text style={styles.pagerLabel}>
            {clampedIndex + 1} of {contacts.length}
          </Text>
          <Pressable
            onPress={() => setIndex((i) => Math.min(contacts.length - 1, i + 1))}
            disabled={clampedIndex === contacts.length - 1}
            style={[
              styles.pagerButton,
              clampedIndex === contacts.length - 1 && styles.pagerButtonDisabled,
            ]}
            accessibilityLabel="Next contact"
          >
            <Ionicons name="chevron-forward" size={28} color={colors.slate} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: touchTarget.spacing,
    gap: touchTarget.spacing * 1.5,
  },
  heading: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
  },
  empty: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
  },
  contactCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: touchTarget.spacing * 1.5,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.slate,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.slate,
  },
  name: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.headline,
    color: colors.ink,
  },
  relationship: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.slate,
  },
  callButton: {
    marginTop: touchTarget.spacing,
    minHeight: touchTarget.comfortable,
    minWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: touchTarget.spacing * 1.5,
    borderRadius: 20,
    backgroundColor: colors.clay,
  },
  callButtonText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.elder.label,
    color: colors.surface,
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: touchTarget.spacing,
  },
  pagerButton: {
    minWidth: touchTarget.minimum,
    minHeight: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.slate,
  },
  pagerButtonDisabled: {
    opacity: 0.3,
  },
  pagerLabel: {
    fontFamily: typography.fontFamily,
    fontSize: typography.elder.body,
    color: colors.inkMuted,
  },
});
