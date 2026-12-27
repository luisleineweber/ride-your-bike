import type { TrainerMetrics } from '@/domain/trainer';
import { adjustHeartRateWatts, initialHeartRateWatts, limitWithoutPulse, type HeartRateStep } from '@/domain/heart-rate-control';
import { gradeAt, nextSpeed, type ElevationProfile } from '@/domain/physics';
import { powerAt, stepAverage, totalSeconds, type Focus, type WorkoutStep } from '@/domain/workout';
import { getPowerZone } from '@/domain/zones';

export type RidePlan =
  | { kind: 'workout'; id: string; title: string; focus: Focus; steps: WorkoutStep[] }
  | { kind: 'heartRate'; id: string; title: string; steps: HeartRateStep[] }
  | { kind: 'route'; id: string; title: string; profile: ElevationProfile }
  | { kind: 'free'; title: string };

export type Rider = { ftp: number; maxHeartRate: number; weightKg: number };
export type RideStatus = 'running' | 'paused' | 'finished';
export type PauseReason = 'user' | 'disconnected' | 'recovered';
export type RideSamples = { interval: number; power: number[]; heartRate: number[]; cadence: number[]; speed: number[] };
/** `start` is the index of the first sample of the lap. */
export type RideLap = { name: string; start: number; targetWatts: number | null };

/** Plain data, so an interrupted ride can be stored and restored. */
export type RideState = {
  plan: RidePlan;
  rider: Rider;
  startedAt: string;
  status: RideStatus;
  pauseReason?: PauseReason;
  /** Seconds into the plan. Differs from the ride time after a skipped interval. */
  position: number;
  /** Multiplier on the plan's power targets. */
  intensity: number;
  /** Power target of free rides and the current output of the heart rate control. */
  manualWatts: number;
  meters: number;
  speed: number;
  samples: RideSamples;
  laps: RideLap[];
};

/** `ease` asks for an easy load in whatever way the trainer supports. */
export type TrainerCommand = { type: 'erg'; watts: number } | { type: 'sim'; grade: number } | { type: 'ease' };

const INTENSITY_LIMITS = { min: 0.7, max: 1.3 };
const FREE_WATT_LIMITS = { min: 40, max: 1000 };
/** A longer gap means that the computer slept. That time is not part of the ride. */
const MAX_GAP_SECONDS = 5;

export const rideSeconds = (ride: RideState) => ride.samples.power.length;
export const planSeconds = (plan: RidePlan) => plan.kind === 'workout' || plan.kind === 'heartRate' ? totalSeconds(plan.steps) : null;
export const routeMeters = (plan: RidePlan) => plan.kind === 'route' ? (plan.profile[plan.profile.length - 1]?.[0] ?? 0) * 1000 : null;

export function describeStep(step: WorkoutStep) {
  if (step.kind === 'Warm-up') return 'Einrollen';
  if (step.kind === 'Cool-down') return 'Ausrollen';
  return getPowerZone(stepAverage(step)).name;
}

/** The step at the current position with its elapsed and remaining seconds. */
export function currentStep(ride: RideState) {
  const { plan } = ride;
  if (plan.kind !== 'workout' && plan.kind !== 'heartRate') return null;
  let start = 0;
  for (let index = 0; index < plan.steps.length; index += 1) {
    const { seconds } = plan.steps[index];
    if (ride.position < start + seconds || index === plan.steps.length - 1) {
      const elapsed = Math.min(seconds, ride.position - start);
      const name = plan.kind === 'heartRate' ? plan.steps[index].name : describeStep(plan.steps[index]);
      return { index, start, elapsed, remaining: seconds - elapsed, seconds, name };
    }
    start += seconds;
  }
  return null;
}

/** Power target in watts, or null when the route's gradient sets the resistance. */
export function targetWatts(ride: RideState): number | null {
  const { plan, rider } = ride;
  if (plan.kind === 'route') return null;
  if (plan.kind === 'workout') {
    const step = currentStep(ride);
    return step ? Math.round(powerAt(plan.steps[step.index], step.elapsed) * rider.ftp * ride.intensity) : null;
  }
  return Math.round(ride.manualWatts);
}

export function currentGrade(ride: RideState) {
  return ride.plan.kind === 'route' ? gradeAt(ride.plan.profile, ride.meters) : 0;
}

export function trainerCommand(ride: RideState): TrainerCommand {
  if (ride.status !== 'running') return { type: 'ease' };
  const watts = targetWatts(ride);
  return watts === null ? { type: 'sim', grade: Math.round(currentGrade(ride) * 1000) / 1000 } : { type: 'erg', watts };
}

function openLap(ride: RideState): RideLap {
  const step = currentStep(ride);
  const target = ride.plan.kind === 'workout' && step
    ? Math.round(stepAverage(ride.plan.steps[step.index]) * ride.rider.ftp * ride.intensity)
    : null;
  return { name: step?.name ?? ride.plan.title, start: rideSeconds(ride), targetWatts: target };
}

export function createRide(plan: RidePlan, rider: Rider, options: { now?: Date; manualWatts?: number } = {}): RideState {
  const ride: RideState = {
    plan,
    rider,
    startedAt: (options.now ?? new Date()).toISOString(),
    status: 'running',
    position: 0,
    intensity: 1,
    manualWatts: plan.kind === 'heartRate' ? initialHeartRateWatts(plan.steps[0], rider.ftp) : options.manualWatts ?? Math.round(rider.ftp * 0.6),
    meters: 0,
    speed: 0,
    samples: { interval: 1, power: [], heartRate: [], cadence: [], speed: [] },
    laps: [],
  };
  return { ...ride, laps: [openLap(ride)] };
}

/** Moves to `position`, opens a new lap on a step change and finishes at the end of the plan. */
function moveTo(ride: RideState, position: number): RideState {
  const total = planSeconds(ride.plan);
  if (total !== null && position >= total) return { ...ride, position: total, status: 'finished' };
  const before = currentStep(ride)?.index;
  const moved = { ...ride, position };
  const index = currentStep(moved)?.index;
  if (index === undefined || before === undefined || index === before) return moved;
  if (moved.plan.kind === 'heartRate') {
    const { ftp } = moved.rider;
    // Keep the learned power level and shift it by the difference between the two bands.
    const shift = initialHeartRateWatts(moved.plan.steps[index], ftp) - initialHeartRateWatts(moved.plan.steps[before], ftp);
    const shifted = Math.max(ftp * 0.35, Math.min(ftp * 1.1, moved.manualWatts + shift));
    moved.manualWatts = limitWithoutPulse(shifted, moved.samples.heartRate, ftp);
  }
  const lap = openLap(moved);
  // A step that was skipped before its first sample leaves no empty lap behind.
  const laps = moved.laps[moved.laps.length - 1]?.start === lap.start ? moved.laps.slice(0, -1) : moved.laps;
  return { ...moved, laps: [...laps, lap] };
}

/** Whole seconds to record since `clock`, and the clock for the next call. */
export function takeSeconds(clock: number, now: number) {
  const seconds = Math.floor((now - clock) / 1000);
  return seconds > MAX_GAP_SECONDS ? { seconds: 0, clock: now } : { seconds: Math.max(0, seconds), clock: clock + Math.max(0, seconds) * 1000 };
}

/**
 * Records one second. The sample arrays grow in place: copying hours of samples every
 * second is wasteful, and the ride is their only owner.
 */
export function advanceSecond(ride: RideState, metrics: TrainerMetrics): RideState {
  if (ride.status !== 'running') return ride;
  const power = Math.max(0, Math.round(metrics.power));
  const speed = nextSpeed(ride.speed, power, currentGrade(ride), ride.rider.weightKg);
  ride.samples.power.push(power);
  ride.samples.heartRate.push(Math.round(metrics.heartRate ?? 0));
  ride.samples.cadence.push(Math.round(metrics.cadence));
  ride.samples.speed.push(Math.round(speed * 36) / 10);
  const next: RideState = { ...ride, speed, meters: ride.meters + speed };

  const end = routeMeters(next.plan);
  if (end !== null && next.meters >= end) return { ...next, meters: end, status: 'finished' };

  const step = currentStep(next);
  if (next.plan.kind === 'heartRate' && step) {
    next.manualWatts = adjustHeartRateWatts({
      watts: next.manualWatts,
      step: next.plan.steps[step.index],
      stepElapsed: step.elapsed,
      history: next.samples.heartRate.slice(-25),
      ftp: next.rider.ftp,
      maxHeartRate: next.rider.maxHeartRate,
    });
  }
  return moveTo(next, next.position + 1);
}

/** A pause by the rider also replaces a pause that would end on its own. */
export function pauseRide(ride: RideState, reason: PauseReason): RideState {
  return ride.status === 'running' || (ride.status === 'paused' && reason === 'user') ? { ...ride, status: 'paused', pauseReason: reason } : ride;
}

export function resumeRide(ride: RideState): RideState {
  return ride.status === 'paused' ? { ...ride, status: 'running', pauseReason: undefined } : ride;
}

export function skipStep(ride: RideState): RideState {
  const step = currentStep(ride);
  return step && ride.status !== 'finished' ? moveTo(ride, step.start + step.seconds) : ride;
}

export function changeIntensity(ride: RideState, delta: number): RideState {
  const intensity = Math.min(INTENSITY_LIMITS.max, Math.max(INTENSITY_LIMITS.min, ride.intensity + delta));
  return { ...ride, intensity: Math.round(intensity * 100) / 100 };
}

export const clampFreeWatts = (watts: number) => Math.min(FREE_WATT_LIMITS.max, Math.max(FREE_WATT_LIMITS.min, Math.round(watts)));

export function changeFreeWatts(ride: RideState, delta: number): RideState {
  return ride.plan.kind === 'free' ? { ...ride, manualWatts: clampFreeWatts(ride.manualWatts + delta) } : ride;
}
