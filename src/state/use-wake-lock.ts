import { useEffect } from 'react';

/** Keeps the display on. Browsers release the lock when the tab is hidden, so it is requested again. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (cancelled) await next.release();
        else lock = next;
      } catch (error) {
        // For example in battery saver mode. The ride continues without the lock.
        console.warn('Display bleibt nicht aktiv', error);
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [active]);
}
