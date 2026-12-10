import { useEffect, useState } from 'react';

import type { Obs } from './queries';

/**
 * Subscribe to a WatermelonDB query observable for the lifetime of a component.
 * `factory` is re-run whenever `deps` change; returns `initial` until the first
 * emission.
 */
export function useObservable<T>(factory: () => Obs<T> | null, deps: unknown[], initial: T): T {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    const obs = factory();
    if (!obs) return;
    const sub = obs.subscribe({
      next: setValue,
      error: (error) => {
        if (__DEV__) console.warn('[useObservable] stream error', error);
      },
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return value;
}
