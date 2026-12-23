const ROLLING_SECONDS = 30;

export const average = (values: ArrayLike<number>) => {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index];
  return values.length ? sum / values.length : 0;
};

/** Fourth-power mean of the 30 s rolling average. `interval` is the seconds between samples. */
export function normalizedPower(power: number[], interval = 1) {
  const window = Math.max(1, Math.round(ROLLING_SECONDS / interval));
  if (power.length < window) return average(power);
  let rolling = 0;
  let total = 0;
  let count = 0;
  for (let index = 0; index < power.length; index += 1) {
    rolling += power[index];
    if (index >= window) rolling -= power[index - window];
    if (index >= window - 1) {
      total += (rolling / window) ** 4;
      count += 1;
    }
  }
  return (total / count) ** 0.25;
}

export function trainingStress(seconds: number, normalized: number, ftp: number) {
  const intensity = normalized / ftp;
  return (seconds / 3600) * intensity * intensity * 100;
}

/** Highest average over a continuous window, or null when the ride is shorter than the window. */
export function bestEffort(power: number[], seconds: number, interval = 1) {
  const window = Math.round(seconds / interval);
  if (window < 1 || power.length < window) return null;
  let rolling = 0;
  let best = 0;
  for (let index = 0; index < power.length; index += 1) {
    rolling += power[index];
    if (index >= window) rolling -= power[index - window];
    if (index >= window - 1) best = Math.max(best, rolling / window);
  }
  return best;
}

/** FTP estimate from the best 20 minutes (95 % rule). Null without a 20-minute effort. */
export function estimateFtp(power: number[], interval = 1) {
  const best = bestEffort(power, 20 * 60, interval);
  return best === null ? null : Math.round(best * 0.95);
}
