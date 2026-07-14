import type { WorkoutInterval } from '@/domain/workout';

export function getActiveInterval(intervals: WorkoutInterval[], elapsedSeconds: number) {
  if (intervals.length === 0) {
    return undefined;
  }

  let remaining = Math.max(0, elapsedSeconds);
  for (const interval of intervals) {
    if (remaining < interval.durationSeconds) {
      return interval;
    }
    remaining -= interval.durationSeconds;
  }

  return intervals[intervals.length - 1];
}

export function getIntervalElapsed(interval: WorkoutInterval, elapsedSeconds: number) {
  return Math.max(0, elapsedSeconds) % interval.durationSeconds;
}

export function getIntervalProgress(interval: WorkoutInterval, elapsedSeconds: number) {
  return Math.min(getIntervalElapsed(interval, elapsedSeconds) / interval.durationSeconds, 1);
}
