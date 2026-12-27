import { average, bestEffort, estimateFtp, normalizedPower, trainingStress } from '@/domain/power-metrics';
import type { RidePlan, RideSamples, RideState } from '@/domain/ride-engine';
import { hardFocuses, type Focus } from '@/domain/workout';

export type LapResult = { name: string; seconds: number; averagePower: number; averageHeartRate: number | null; targetWatts: number | null };

export type Ride = {
  id: string;
  kind: RidePlan['kind'];
  planId?: string;
  focus?: Focus;
  title: string;
  startedAt: string;
  completed: boolean;
  seconds: number;
  distanceKm: number;
  ftp: number;
  averagePower: number;
  normalizedPower: number;
  maxPower: number;
  intensityFactor: number;
  tss: number;
  averageHeartRate: number | null;
  maxHeartRate: number | null;
  averageCadence: number;
  kilojoules: number;
  /** Watts for the best 5 s, 1 min, 5 min and 20 min. */
  bests: Partial<Record<'5' | '60' | '300' | '1200', number>>;
  laps: LapResult[];
  /** Null when the curve was removed to free browser storage. */
  samples: RideSamples | null;
};

export const MIN_RIDE_SECONDS = 60;
export const RIDES_KEY = 'ride-your-bike:rides';
export const LEGACY_KEY = 'ride-your-bike:completed-rides';
export const ACTIVE_KEY = 'ride-your-bike:active-ride';
const bestWindows = [5, 60, 300, 1200] as const;

function heartRateStats(values: number[]) {
  const measured = values.filter((value) => value > 0);
  return measured.length ? { average: Math.round(average(measured)), max: measured.reduce((max, value) => Math.max(max, value), 0) } : null;
}

function summarizeSamples(samples: RideSamples, seconds: number, ftp: number) {
  const { power, interval } = samples;
  const normalized = normalizedPower(power, interval);
  const heartRate = heartRateStats(samples.heartRate);
  const bests: Ride['bests'] = {};
  bestWindows.forEach((window) => {
    const best = bestEffort(power, window, interval);
    if (best !== null) bests[`${window}`] = Math.round(best);
  });
  return {
    averagePower: Math.round(average(power)),
    normalizedPower: Math.round(normalized),
    maxPower: power.reduce((max, value) => Math.max(max, value), 0),
    intensityFactor: Math.round((normalized / ftp) * 100) / 100,
    tss: Math.round(trainingStress(seconds, normalized, ftp)),
    averageHeartRate: heartRate?.average ?? null,
    maxHeartRate: heartRate?.max ?? null,
    averageCadence: Math.round(average(samples.cadence.filter((value) => value > 0))),
    kilojoules: Math.round((average(power) * seconds) / 1000),
    bests,
  };
}

export function toRide(state: RideState): Ride {
  const { plan, rider, samples } = state;
  const seconds = samples.power.length;
  return {
    id: `ride-${state.startedAt}`,
    kind: plan.kind,
    planId: 'id' in plan ? plan.id : undefined,
    focus: plan.kind === 'workout' ? plan.focus : undefined,
    title: plan.title,
    startedAt: state.startedAt,
    completed: state.status === 'finished' || plan.kind === 'free',
    seconds,
    distanceKm: Math.round(state.meters / 10) / 100,
    ftp: rider.ftp,
    ...summarizeSamples(samples, seconds, rider.ftp),
    laps: state.laps.map((lap, index) => {
      const end = state.laps[index + 1]?.start ?? seconds;
      return {
        name: lap.name,
        seconds: end - lap.start,
        averagePower: Math.round(average(samples.power.slice(lap.start, end))),
        averageHeartRate: heartRateStats(samples.heartRate.slice(lap.start, end))?.average ?? null,
        targetWatts: lap.targetWatts,
      };
    }).filter((lap) => lap.seconds > 0),
    samples,
  };
}

/**
 * A higher FTP that the ride proves, or null. Changes below 2 % are noise. No ride suggests a lower
 * value: the trainer holds the prescribed watts, so an easier ride only shows what was asked for.
 */
export function suggestFtp(ride: Ride, currentFtp: number) {
  const estimate = ride.samples ? estimateFtp(ride.samples.power, ride.samples.interval) : null;
  return estimate !== null && estimate > currentFtp * 1.02 ? estimate : null;
}

export const isHardRide = (ride: Ride) => ride.seconds >= 15 * 60
  && (ride.intensityFactor >= 0.85 || (ride.completed && ride.focus !== undefined && hardFocuses.includes(ride.focus)));

type LegacyRide = {
  id: string;
  title: string;
  subtitle: string;
  startedAt: string;
  durationSeconds: number;
  distanceKm: number;
  samples: Array<{ power: number; heartRate: number; cadence: number; speed: number }>;
};

/** Rides from before the engine rewrite. Their stored key figures were wrong, so they are recalculated. */
export function migrateLegacyRide(legacy: LegacyRide, ftp: number): Ride {
  const samples: RideSamples = {
    interval: Math.max(1, Math.round(legacy.durationSeconds / legacy.samples.length)),
    power: legacy.samples.map((sample) => sample.power),
    heartRate: legacy.samples.map((sample) => sample.heartRate),
    cadence: legacy.samples.map((sample) => sample.cadence),
    speed: legacy.samples.map((sample) => sample.speed),
  };
  return {
    id: legacy.id,
    kind: legacy.subtitle === 'Intervalle' ? 'workout' : legacy.subtitle === 'Route' ? 'route' : 'free',
    title: legacy.title,
    startedAt: legacy.startedAt,
    completed: true,
    seconds: legacy.durationSeconds,
    distanceKm: legacy.distanceKm,
    ftp,
    ...summarizeSamples(samples, legacy.durationSeconds, ftp),
    laps: [],
    samples,
  };
}

const isDate = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));

function isSamples(value: unknown): value is RideSamples {
  const samples = value as Partial<RideSamples> | null | undefined;
  if (!samples || !(Number(samples.interval) > 0) || !Array.isArray(samples.power)) return false;
  const { length } = samples.power;
  return [samples.power, samples.heartRate, samples.cadence, samples.speed].every((values) => Array.isArray(values) && values.length === length && values.every(Number.isFinite));
}

function isRide(value: unknown): value is Ride {
  const ride = value as Partial<Ride> | null;
  return typeof ride === 'object' && ride !== null && typeof ride.id === 'string' && typeof ride.title === 'string' && isDate(ride.startedAt)
    && [ride.seconds, ride.distanceKm, ride.averagePower, ride.normalizedPower, ride.maxPower, ride.intensityFactor, ride.tss, ride.averageCadence, ride.kilojoules].every(Number.isFinite)
    && Array.isArray(ride.laps) && typeof ride.bests === 'object' && ride.bests !== null && (ride.samples === null || isSamples(ride.samples));
}

function isLegacyRide(value: unknown): value is LegacyRide {
  const ride = value as Partial<LegacyRide> | null;
  return typeof ride === 'object' && ride !== null && typeof ride.id === 'string' && isDate(ride.startedAt) && Number(ride.durationSeconds) > 0 && Number.isFinite(ride.distanceKm)
    && Array.isArray(ride.samples) && ride.samples.length > 0
    && ride.samples.every((sample) => sample && [sample.power, sample.heartRate, sample.cadence, sample.speed].every(Number.isFinite));
}

function isRideState(value: unknown): value is RideState {
  const ride = value as Partial<RideState> | null;
  if (typeof ride !== 'object' || ride === null || !ride.plan || !ride.rider || !isDate(ride.startedAt) || !Array.isArray(ride.laps) || !isSamples(ride.samples)) return false;
  const { plan, rider } = ride;
  const hasPlan = plan.kind === 'free' || (plan.kind === 'route' ? Array.isArray(plan.profile) && plan.profile.length > 0 : Array.isArray(plan.steps) && plan.steps.length > 0);
  return hasPlan && [rider.ftp, rider.maxHeartRate, rider.weightKg, ride.position, ride.intensity, ride.manualWatts, ride.meters, ride.speed].every(Number.isFinite);
}

const storage = () => globalThis.localStorage as Storage | undefined;

/** Damaged entries are returned too, so the caller can keep them before the next save drops them. */
export function loadRides(ftp: number): { rides: Ride[]; damaged: unknown[] } {
  const current = storage()?.getItem(RIDES_KEY);
  if (current) {
    const entries = JSON.parse(current) as unknown[];
    return { rides: entries.filter(isRide), damaged: entries.filter((entry) => !isRide(entry)) };
  }
  const entries = JSON.parse(storage()?.getItem(LEGACY_KEY) ?? '[]') as unknown[];
  return {
    rides: entries.filter(isLegacyRide).map((ride) => migrateLegacyRide(ride, ftp)),
    damaged: entries.filter((entry) => !isLegacyRide(entry)),
  };
}

const isQuotaError = (error: unknown) => error instanceof Error && /quota/i.test(`${error.name} ${error.message}`);

/**
 * Stores all rides. When the browser storage is full, the oldest curves are removed first;
 * key figures always stay. Returns what was stored, so the caller can tell the user.
 */
export function saveRides(rides: Ride[]): { rides: Ride[]; removedCurves: number } {
  let stored = [...rides].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  let removedCurves = 0;
  for (;;) {
    try {
      storage()?.setItem(RIDES_KEY, JSON.stringify(stored));
      return { rides: stored, removedCurves };
    } catch (error) {
      const oldest = stored.map((ride) => ride.samples !== null).lastIndexOf(true);
      if (!isQuotaError(error) || oldest < 1) throw error;
      stored = stored.map((ride, index) => index === oldest ? { ...ride, samples: null } : ride);
      removedCurves += 1;
    }
  }
}

export function clearRides() {
  [RIDES_KEY, LEGACY_KEY, ACTIVE_KEY].forEach((key) => storage()?.removeItem(key));
}

export function saveActiveRide(ride: RideState | null) {
  if (ride) storage()?.setItem(ACTIVE_KEY, JSON.stringify(ride));
  else storage()?.removeItem(ACTIVE_KEY);
}

export function loadActiveRide(): RideState | null {
  const stored = storage()?.getItem(ACTIVE_KEY);
  if (!stored) return null;
  const ride: unknown = JSON.parse(stored);
  if (!isRideState(ride)) throw new Error('Die gespeicherte Fahrt ist unvollständig.');
  if (ride.samples.power.length < MIN_RIDE_SECONDS) return null;
  return ride.status === 'finished' ? ride : { ...ride, status: 'paused', pauseReason: 'recovered' };
}
