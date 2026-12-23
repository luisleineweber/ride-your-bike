import { createWorkout, type Workout } from '@/domain/workout';

export const FAVORITES_KEY = 'ride-your-bike:favorites';
export const IMPORTED_KEY = 'ride-your-bike:imported-workouts';

const storage = () => globalThis.localStorage as Storage | undefined;

export function loadFavorites(): string[] {
  const stored = storage()?.getItem(FAVORITES_KEY);
  return stored ? (JSON.parse(stored) as unknown[]).filter((id): id is string => typeof id === 'string') : [];
}

export const saveFavorites = (ids: string[]) => storage()?.setItem(FAVORITES_KEY, JSON.stringify(ids));

/** Only the source data is stored. Focus and load are derived again, so better rules reach old imports too. */
export function loadImportedWorkouts(): Workout[] {
  const stored = storage()?.getItem(IMPORTED_KEY);
  if (!stored) return [];
  return (JSON.parse(stored) as Array<Pick<Workout, 'id' | 'title' | 'steps' | 'source'>>)
    .map(({ id, title, steps, source }) => createWorkout({ id, title, steps, source, origin: 'imported' }));
}

export function saveImportedWorkouts(workouts: Workout[]) {
  storage()?.setItem(IMPORTED_KEY, JSON.stringify(workouts.map(({ id, title, steps, source }) => ({ id, title, steps, source }))));
}

export function clearLibrary() {
  [FAVORITES_KEY, IMPORTED_KEY].forEach((key) => storage()?.removeItem(key));
}
