import { useEffect, useState } from 'react';

import { setPreferredLanguage } from '@/voice';

import type PatientProfile from './models/PatientProfile';
import { observeActivePatient } from './queries';

type PatientState = {
  patient: PatientProfile | null;
  loading: boolean;
};

/**
 * Observes the active patient and pushes their preferred language into the
 * speech layer on every change. Reactive (not a one-shot fetch) so edits
 * made on the Settings tab's "Patient profile" section — name, photo — show
 * up on the Overview header and elsewhere without an app restart.
 */
export function usePatient(): PatientState {
  const [state, setState] = useState<PatientState>({ patient: null, loading: true });

  useEffect(() => {
    const sub = observeActivePatient().subscribe({
      next: (rows) => {
        const patient = rows[0] ?? null;
        setPreferredLanguage(patient?.preferredLanguage);
        setState({ patient, loading: false });
      },
      error: (error) => {
        if (__DEV__) console.warn('[usePatient] failed to load', error);
        setState({ patient: null, loading: false });
      },
    });
    return () => sub.unsubscribe();
  }, []);

  return state;
}
