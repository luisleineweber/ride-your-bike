import { average } from '@/domain/power-metrics';

export type HeartRateStep = { name: string; seconds: number; low: number; high: number };

const ADJUST_EVERY_SECONDS = 10;
const LOOKAHEAD_SECONDS = 25;

/** Starting power for a target, from the roughly linear relation of heart rate and power. */
export function initialHeartRateWatts(step: HeartRateStep, ftp: number) {
  const fraction = ((step.low + step.high) / 2 - 0.4) / 0.5;
  return Math.round(ftp * Math.min(1, Math.max(0.35, fraction)));
}

/** Without a reading in the last five seconds the only safe choice is an easy load. */
export function limitWithoutPulse(watts: number, history: number[], ftp: number) {
  const isLost = history.length > 0 && history.slice(-5).every((value) => value <= 0);
  return isLost ? Math.min(watts, Math.round(ftp * 0.5)) : watts;
}

/**
 * Moves the power towards the middle of the heart rate band. Heart rate lags behind power,
 * so the controller acts on where the current trend will lead, in small steps.
 */
export function adjustHeartRateWatts(input: { watts: number; step: HeartRateStep; stepElapsed: number; history: number[]; ftp: number; maxHeartRate: number }) {
  const { watts, step, stepElapsed, history, ftp, maxHeartRate } = input;
  const recent = history.slice(-5).filter((value) => value > 0);
  if (!recent.length) return limitWithoutPulse(watts, history, ftp);
  if (stepElapsed < 20 || stepElapsed % ADJUST_EVERY_SECONDS !== 0) return watts;
  const now = average(recent);
  const earlier = history.slice(-25, -20).filter((value) => value > 0);
  const slope = earlier.length ? (now - average(earlier)) / 20 : 0;
  const predicted = now + slope * LOOKAHEAD_SECONDS;
  const low = step.low * maxHeartRate;
  const high = step.high * maxHeartRate;
  const margin = (high - low) / 4;
  if (predicted >= low + margin && predicted <= high - margin) return watts;
  const error = (low + high) / 2 - predicted;
  const change = Math.min(ftp * 0.03, Math.max(-ftp * 0.05, error * ftp * 0.002));
  return Math.round(Math.min(ftp * 1.1, Math.max(ftp * 0.35, watts + change)));
}
