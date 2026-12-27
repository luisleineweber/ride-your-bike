import { isHardRide, type Ride } from '@/domain/history';
import type { Focus, Workout } from '@/domain/workout';

const DAY = 24 * 3600 * 1000;
const FITNESS_DAYS = 42;
const FATIGUE_DAYS = 7;
/** Before this, the averages mostly show that recording just began. */
const MIN_DAYS_FOR_FORM = 14;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
/** Calendar days between two dates. Rounding absorbs daylight saving changes. */
export const daysBetween = (from: Date, to: Date) => Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);

export function startOfWeek(date: Date) {
  const day = startOfDay(date);
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
}

export function sumRides(rides: Ride[]) {
  return {
    rides: rides.length,
    seconds: rides.reduce((sum, ride) => sum + ride.seconds, 0),
    tss: rides.reduce((sum, ride) => sum + ride.tss, 0),
    distanceKm: rides.reduce((sum, ride) => sum + ride.distanceKm, 0),
  };
}

export function getTrainingLoad(rides: Ride[], now = new Date()) {
  const byAge = new Map<number, number>();
  rides.forEach((ride) => {
    const age = daysBetween(new Date(ride.startedAt), now);
    if (age >= 0) byAge.set(age, (byAge.get(age) ?? 0) + ride.tss);
  });
  const oldest = Math.max(0, ...byAge.keys());
  let fitness = 0;
  let fatigue = 0;
  for (let age = oldest; age >= 0; age -= 1) {
    const tss = byAge.get(age) ?? 0;
    fitness += (tss - fitness) / FITNESS_DAYS;
    fatigue += (tss - fatigue) / FATIGUE_DAYS;
  }
  return {
    fitness: Math.round(fitness),
    fatigue: Math.round(fatigue),
    form: Math.round(fitness) - Math.round(fatigue),
    reliable: oldest >= MIN_DAYS_FOR_FORM && rides.length >= 4,
  };
}

const rotation: Focus[] = ['sweetSpot', 'vo2max', 'threshold'];

/** Decides what kind of session fits today, and why. */
export function chooseFocus(rides: Ride[], now = new Date()): { focuses: Focus[]; maxDifficulty: number; reason: string } {
  const past = rides
    .map((ride) => ({ ride, age: daysBetween(new Date(ride.startedAt), now) }))
    .filter(({ age }) => age >= 0)
    .sort((a, b) => a.age - b.age);
  const load = getTrainingLoad(rides, now);
  const hard = past.filter(({ ride }) => isHardRide(ride));

  if (!past.length) return { focuses: ['endurance', 'tempo'], maxDifficulty: 2, reason: 'Zum Einstieg eine ruhige Fahrt. Danach passt sich der Vorschlag an dein Training an.' };
  if (past[0].age >= 10) return { focuses: ['endurance'], maxDifficulty: 2, reason: `Deine letzte Fahrt ist ${past[0].age} Tage her. Steig locker wieder ein.` };
  if (hard[0]?.age === 0) return { focuses: ['recovery'], maxDifficulty: 1, reason: 'Du bist heute schon hart gefahren.' };
  if (load.reliable && load.form <= -20) return { focuses: ['recovery', 'endurance'], maxDifficulty: 1, reason: 'Du hast zuletzt viel trainiert. Heute hilft Erholung mehr als Belastung.' };
  if (hard[0]?.age === 1) return { focuses: ['endurance', 'recovery'], maxDifficulty: 2, reason: 'Gestern war hart. Fahr heute locker, damit der Reiz wirkt.' };
  if (hard.filter(({ age }) => age < 7).length >= 2) return { focuses: ['endurance'], maxDifficulty: 3, reason: 'Du hattest in sieben Tagen zwei harte Einheiten. Jetzt zählt Grundlage.' };
  if (past.length < 3) return { focuses: ['tempo', 'sweetSpot'], maxDifficulty: 3, reason: 'Ein moderater Reiz, während die App deine Belastung kennenlernt.' };

  const lastSeen = (focus: Focus) => past.find(({ ride }) => ride.focus === focus)?.age ?? 9999;
  const focus = [...rotation].sort((a, b) => lastSeen(b) - lastSeen(a))[0];
  return { focuses: [focus], maxDifficulty: load.reliable && load.fitness >= 40 ? 5 : 4, reason: 'Du bist erholt. Heute passt eine Einheit mit Intensität.' };
}

/** The best matching workout for the available time. `variant` walks through the ranking. */
export function recommendWorkout(workouts: Workout[], rides: Ride[], minutes: number, variant = 0, now = new Date()): { workout: Workout; reason: string } | null {
  const { focuses, maxDifficulty, reason } = chooseFocus(rides, now);
  const recentlyRidden = new Set(rides.filter((ride) => daysBetween(new Date(ride.startedAt), now) < 14).map((ride) => ride.planId));
  const penalty = (workout: Workout) => {
    const overtime = workout.seconds / 60 - minutes;
    return focuses.indexOf(workout.focus) * 15
      + (overtime > 0 ? overtime * 4 : -overtime)
      + Math.max(0, workout.difficulty - maxDifficulty) * 40
      + (recentlyRidden.has(workout.id) ? 20 : 0);
  };
  const ranked = workouts
    .filter((workout) => focuses.includes(workout.focus))
    .map((workout) => ({ workout, penalty: penalty(workout) }))
    .sort((a, b) => a.penalty - b.penalty || a.workout.id.localeCompare(b.workout.id))
    // Many workouts share a title. A second suggestion should look different from the first.
    .filter(({ workout }, index, all) => all.findIndex((item) => item.workout.title === workout.title) === index)
    .slice(0, 8);
  return ranked.length ? { workout: ranked[variant % ranked.length].workout, reason } : null;
}
