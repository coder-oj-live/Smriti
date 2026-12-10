import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { AppMode } from './ModeToggle';

/** Route each mode lands on. Elder → home, Caregiver → the overview. */
export const MODE_ROUTES = {
  elder: '/home',
  caregiver: '/overview',
} as const satisfies Record<AppMode, string>;

type ModeContextValue = {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
};

const ModeContext = createContext<ModeContextValue | null>(null);

type ModeProviderProps = {
  children: ReactNode;
  initialMode?: AppMode;
};

/**
 * Holds the active app mode. Phase 2 persists this to local storage so the app
 * reopens in the last-used mode; for now it resets to `initialMode` each launch.
 */
export function ModeProvider({ children, initialMode = 'elder' }: ModeProviderProps) {
  const [mode, setMode] = useState<AppMode>(initialMode);
  const value = useMemo(() => ({ mode, setMode }), [mode]);
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode(): ModeContextValue {
  const ctx = useContext(ModeContext);
  if (!ctx) {
    throw new Error('useMode must be used within a ModeProvider');
  }
  return ctx;
}
