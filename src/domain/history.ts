export type WorkoutResultStatus = 'completed' | 'aborted' | 'incomplete' | 'error';

export type RideSample = {
  elapsedSeconds: number;
  power: number;
  heartRate: number;
  cadence: number;
  speed: number;
};

export type RideInterval = {
  id: string;
  name: string;
  type: 'warmup' | 'steady' | 'interval' | 'recovery';
  durationSeconds: number;
  averagePower: number;
};

export type CompletedRide = {
  id: string;
  title: string;
  subtitle: string;
  startedAt: string;
  durationSeconds: number;
  distanceKm: number;
  averagePower: number;
  normalizedPower: number;
  maxPower: number;
  averageHeartRate: number;
  maxHeartRate: number;
  averageCadence: number;
  calories: number;
  status: WorkoutResultStatus;
  samples: RideSample[];
  intervals: RideInterval[];
};

const historyStorageKey = 'ride-your-bike:completed-rides';

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function isRideSample(value: unknown): value is RideSample {
  if (!value || typeof value !== 'object') return false;
  const sample = value as Partial<RideSample>;
  return isNumber(sample.elapsedSeconds) && isNumber(sample.power) && isNumber(sample.heartRate) && isNumber(sample.cadence) && isNumber(sample.speed);
}

function isRideInterval(value: unknown): value is RideInterval {
  if (!value || typeof value !== 'object') return false;
  const interval = value as Partial<RideInterval>;
  return typeof interval.id === 'string'
    && typeof interval.name === 'string'
    && (interval.type === 'warmup' || interval.type === 'steady' || interval.type === 'interval' || interval.type === 'recovery')
    && isNumber(interval.durationSeconds)
    && isNumber(interval.averagePower);
}

function isCompletedRide(value: unknown): value is CompletedRide {
  if (!value || typeof value !== 'object') return false;
  const ride = value as Partial<CompletedRide>;
  return typeof ride.id === 'string'
    && typeof ride.title === 'string'
    && typeof ride.subtitle === 'string'
    && typeof ride.startedAt === 'string'
    && ride.status === 'completed'
    && isNumber(ride.durationSeconds)
    && isNumber(ride.distanceKm)
    && isNumber(ride.averagePower)
    && isNumber(ride.normalizedPower)
    && isNumber(ride.maxPower)
    && isNumber(ride.averageHeartRate)
    && isNumber(ride.maxHeartRate)
    && isNumber(ride.averageCadence)
    && isNumber(ride.calories)
    && Array.isArray(ride.samples)
    && ride.samples.every(isRideSample)
    && Array.isArray(ride.intervals)
    && ride.intervals.every(isRideInterval);
}

export function loadStoredCompletedRides(): CompletedRide[] {
  try {
    const stored = globalThis.localStorage?.getItem(historyStorageKey);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as CompletedRide[];
    return Array.isArray(parsed) ? parsed.filter(isCompletedRide) : [];
  } catch {
    return [];
  }
}

export function clearStoredCompletedRides() {
  try {
    globalThis.localStorage?.removeItem(historyStorageKey);
  } catch {
    // Native targets keep the ride in app state.
  }
}

export function saveCompletedRide(ride: CompletedRide) {
  if (ride.status !== 'completed') return;
  try {
    globalThis.localStorage?.setItem(historyStorageKey, JSON.stringify([ride, ...loadStoredCompletedRides()].slice(0, 50)));
  } catch {
    // Native targets keep the ride in app state.
  }
}

export function getCompletedRides(source: CompletedRide[] = []) {
  return source.filter((ride) => ride.status === 'completed' && ride.durationSeconds >= 600 && ride.samples.length >= 3);
}
