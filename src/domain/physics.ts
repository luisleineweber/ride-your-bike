const GRAVITY = 9.81;
const ROLLING_RESISTANCE = 0.004;
const DRAG_AREA = 0.32;
const AIR_DENSITY = 1.225;
const DRIVETRAIN = 0.97;
const BIKE_KG = 9;
const SUBSTEPS = 10;

/** Advances the virtual speed (m/s) by one second. `grade` is a fraction, for example 0.05. */
export function nextSpeed(speed: number, watts: number, grade: number, riderKg: number) {
  const mass = riderKg + BIKE_KG;
  let velocity = Math.max(0, speed);
  for (let index = 0; index < SUBSTEPS; index += 1) {
    const force = mass * GRAVITY * (ROLLING_RESISTANCE + grade) + 0.5 * AIR_DENSITY * DRAG_AREA * velocity ** 2;
    const energy = 0.5 * mass * velocity ** 2 + (watts * DRIVETRAIN - force * velocity) / SUBSTEPS;
    velocity = Math.sqrt(Math.max(0, (2 * energy) / mass));
  }
  return velocity;
}

export type ElevationProfile = Array<[km: number, meters: number]>;

/** Grade at a distance, limited to what trainers can simulate. */
export function gradeAt(profile: ElevationProfile, meters: number) {
  const km = meters / 1000;
  for (let index = 1; index < profile.length; index += 1) {
    const [startKm, startElevation] = profile[index - 1];
    const [endKm, endElevation] = profile[index];
    if (km < endKm && endKm > startKm) return Math.min(0.2, Math.max(-0.1, (endElevation - startElevation) / ((endKm - startKm) * 1000)));
  }
  return 0;
}

export function estimateRouteSeconds(profile: ElevationProfile, watts: number, riderKg: number) {
  const total = (profile[profile.length - 1]?.[0] ?? 0) * 1000;
  let meters = 0;
  let speed = 0;
  let seconds = 0;
  while (meters < total && seconds < 24 * 3600) {
    speed = nextSpeed(speed, watts, gradeAt(profile, meters), riderKg);
    meters += Math.max(speed, 0.5);
    seconds += 1;
  }
  return seconds;
}

/** Key figures that match what the ride simulates. */
export function routeFacts(profile: ElevationProfile) {
  let climb = 0;
  let maxGrade = 0;
  for (let index = 1; index < profile.length; index += 1) {
    const [startKm, start] = profile[index - 1];
    climb += Math.max(0, profile[index][1] - start);
    maxGrade = Math.max(maxGrade, gradeAt(profile, startKm * 1000));
  }
  return { distanceKm: profile[profile.length - 1][0], climbMeters: Math.round(climb), maxGrade };
}
