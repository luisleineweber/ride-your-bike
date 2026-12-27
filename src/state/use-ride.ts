import { useCallback, useEffect, useRef, useState } from 'react';

import { loadActiveRide, saveActiveRide } from '@/domain/history';
import { advanceSecond, createRide, currentStep, pauseRide, resumeRide, rideSeconds, takeSeconds, trainerCommand, type Rider, type RidePlan, type RideState } from '@/domain/ride-engine';
import { beep, unlockSound } from '@/state/sounds';
import type { DeviceManager } from '@/trainers/device-manager';

const CHECK_INTERVAL = 250;
const STORE_EVERY_SECONDS = 10;

/** Runs the active ride: clock, recording, trainer commands and crash protection. */
export function useRide(devices: DeviceManager, options: { sounds: boolean }) {
  const rideRef = useRef<RideState | null>(null);
  const clockRef = useRef(0);
  const storedBlockRef = useRef(0);
  const soundsRef = useRef(options.sounds);
  soundsRef.current = options.sounds;
  const [ride, setRide] = useState<RideState | null>(null);
  const [isBackupFailing, setIsBackupFailing] = useState(false);

  const update = useCallback((next: RideState | null) => {
    rideRef.current = next;
    setRide(next);
    if (next) devices.send(trainerCommand(next));
  }, [devices]);

  const store = useCallback((next: RideState | null) => {
    try {
      saveActiveRide(next);
      setIsBackupFailing(false);
    } catch (error) {
      console.error('Die Zwischensicherung der Fahrt ist fehlgeschlagen', error);
      setIsBackupFailing(next !== null);
    }
  }, []);

  const tick = useCallback(() => {
    const before = rideRef.current;
    if (before?.status !== 'running') return;
    const { seconds, clock } = takeSeconds(clockRef.current, Date.now());
    clockRef.current = clock;
    if (seconds < 1) return;
    let next = before;
    for (let second = 0; second < seconds; second += 1) next = advanceSecond(next, devices.readMetrics());
    update(next);

    if (soundsRef.current) {
      const step = currentStep(next);
      if (next.status === 'finished' || step?.index !== currentStep(before)?.index) beep('change');
      else if (step && step.remaining <= 3 && step.seconds >= 10) beep('countdown');
    }
    // One tick can cover several seconds, so this checks for a crossed boundary instead of an exact second.
    const block = Math.floor(rideSeconds(next) / STORE_EVERY_SECONDS);
    if (next.status === 'finished' || block !== storedBlockRef.current) {
      storedBlockRef.current = block;
      store(next);
    }
  }, [devices, store, update]);

  useEffect(() => {
    const timer = setInterval(tick, CHECK_INTERVAL);
    // Browsers slow down timers in hidden tabs. Sensor data still arrives and keeps the clock running.
    const unsubscribe = devices.subscribe(() => {
      const current = rideRef.current;
      const { status } = devices.getSnapshot().trainer;
      if (current?.status === 'running' && status !== 'connected') update(pauseRide(current, 'disconnected'));
      else if (current?.pauseReason === 'disconnected' && status === 'connected') {
        clockRef.current = Date.now();
        update(resumeRide(current));
      } else tick();
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [devices, tick, update]);

  const isActive = ride !== null && ride.status !== 'finished';
  useEffect(() => {
    if (!isActive || typeof window === 'undefined' || !window.addEventListener) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const storeNow = () => store(rideRef.current);
    window.addEventListener('beforeunload', warn);
    window.addEventListener('pagehide', storeNow);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('pagehide', storeNow);
    };
  }, [isActive, store]);

  const start = useCallback((plan: RidePlan, rider: Rider, manualWatts?: number) => {
    unlockSound();
    clockRef.current = Date.now();
    update(createRide(plan, rider, { manualWatts }));
  }, [update]);

  const pause = useCallback(() => {
    if (!rideRef.current) return;
    const next = pauseRide(rideRef.current, 'user');
    update(next);
    store(next);
  }, [store, update]);

  const resume = useCallback(() => {
    if (!rideRef.current) return;
    unlockSound();
    if (devices.getSnapshot().trainer.status !== 'connected') {
      // The ride continues as soon as the trainer is back.
      update({ ...rideRef.current, pauseReason: 'disconnected' });
      return;
    }
    clockRef.current = Date.now();
    update(resumeRide(rideRef.current));
  }, [devices, update]);

  const change = useCallback((action: (current: RideState) => RideState) => {
    if (rideRef.current) update(action(rideRef.current));
  }, [update]);

  const close = useCallback(() => {
    // Leaves the trainer at an easy load instead of the last interval.
    if (rideRef.current) devices.send({ type: 'ease' });
    update(null);
    store(null);
  }, [devices, store, update]);

  const restore = useCallback(() => {
    const stored = loadActiveRide();
    if (stored) update(stored);
  }, [update]);

  return { ride, isBackupFailing, start, pause, resume, change, close, restore };
}
