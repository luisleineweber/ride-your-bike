import { useCallback, useMemo, useState } from 'react';

import { clearRides, LEGACY_KEY, loadRides, RIDES_KEY, saveRides, type Ride } from '@/domain/history';
import { createWorkout, type Workout } from '@/domain/workout';
import { parseZwo } from '@/domain/zwo';
import { catalogWorkouts } from '@/features/workouts/catalog';
import { clearUserSettings, defaultUserSettings, hasStoredSettings, loadUserSettings, normalizeSettings, saveUserSettings, SETTINGS_KEY, type UserSettings } from '@/profile/user-settings';
import { clearLibrary, FAVORITES_KEY, IMPORTED_KEY, loadFavorites, loadImportedWorkouts, saveFavorites, saveImportedWorkouts } from '@/state/library-storage';
import { isStorageBlocked, keepCopy, setAside } from '@/state/stored-data';

/** Reads stored data. Unreadable data is moved aside, so nothing overwrites it, and the user is told. */
function readStored<T>(key: string, label: string, load: () => T, fallback: T, problems: string[]): T {
  try {
    return load();
  } catch (error) {
    console.error(`${label} sind beschädigt`, error);
    problems.push(`${label} konnten nicht gelesen werden. Die Rohdaten liegen im Browser-Speicher unter „${setAside(key)}“.`);
    return fallback;
  }
}

function readRides(ftp: number, problems: string[]): Ride[] {
  // Rides from the old app version stay under their own key.
  const key = globalThis.localStorage?.getItem(RIDES_KEY) ? RIDES_KEY : LEGACY_KEY;
  const { rides, damaged } = readStored(key, 'Deine Fahrten', () => loadRides(ftp), { rides: [], damaged: [] }, problems);
  if (damaged.length) {
    const label = damaged.length === 1 ? 'Eine beschädigte Fahrt fehlt' : `${damaged.length} beschädigte Fahrten fehlen`;
    try {
      const { copyKey, isNew } = keepCopy(key, JSON.stringify(damaged));
      if (isNew) problems.push(`${label} im Verlauf. Die Rohdaten liegen im Browser-Speicher unter „${copyKey}“.`);
    } catch (error) {
      console.error('Beschädigte Fahrten ließen sich nicht sichern', error);
      problems.push(`${label} im Verlauf. Für eine Kopie ist kein Platz, die nächste Fahrt überschreibt die Rohdaten.`);
    }
  }
  return rides;
}

function loadAll() {
  const problems: string[] = [];
  if (isStorageBlocked()) {
    problems.push('Der Browser sperrt den Speicher für diese Seite. Fahrten und Einstellungen gehen beim Schließen verloren.');
    return { settings: defaultUserSettings, isSetUp: false, rides: [], favorites: [], imported: [], problems };
  }
  const settings = readStored(SETTINGS_KEY, 'Deine Einstellungen', loadUserSettings, defaultUserSettings, problems);
  return {
    settings,
    isSetUp: hasStoredSettings(),
    rides: readRides(settings.ftp, problems),
    favorites: readStored(FAVORITES_KEY, 'Deine Favoriten', loadFavorites, [] as string[], problems),
    imported: readStored(IMPORTED_KEY, 'Deine importierten Workouts', loadImportedWorkouts, [] as Workout[], problems),
    problems,
  };
}

/** Everything the app stores on this device. */
export function useAppData() {
  const [initial] = useState(loadAll);
  const [settings, setSettings] = useState(initial.settings);
  const [isSetUp, setIsSetUp] = useState(initial.isSetUp);
  const [rides, setRides] = useState<Ride[]>(initial.rides);
  const [favorites, setFavorites] = useState<string[]>(initial.favorites);
  const [imported, setImported] = useState<Workout[]>(initial.imported);
  const [problems, setProblems] = useState(initial.problems);
  const workouts = useMemo(() => [...imported, ...catalogWorkouts], [imported]);

  /** Runs a write. A failure stays visible instead of losing data silently. */
  const write = useCallback((label: string, action: () => void) => {
    try {
      action();
    } catch (error) {
      console.error(label, error);
      setProblems((current) => [...current.filter((item) => item !== label), label]);
    }
  }, []);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    const next = normalizeSettings({ ...settings, ...updates });
    setSettings(next);
    setIsSetUp(true);
    write('Die Einstellungen konnten nicht gespeichert werden.', () => saveUserSettings(next));
  }, [settings, write]);

  /** Changes the list only once it is stored. Throws when that fails. */
  const storeRides = useCallback((next: Ride[]) => {
    const result = saveRides(next);
    setRides(result.rides);
    if (result.removedCurves) setProblems((current) => [...current, `Der Browser-Speicher ist voll. Bei ${result.removedCurves} alten Fahrten wurden die Kurven entfernt. Die Kennzahlen bleiben.`]);
  }, []);

  /** Throws when the ride cannot be stored. The caller must then keep it. */
  const addRide = useCallback((ride: Ride) => storeRides([ride, ...rides.filter((item) => item.id !== ride.id)]), [rides, storeRides]);
  const deleteRide = useCallback((id: string) => write('Die Fahrt konnte nicht gelöscht werden.', () => storeRides(rides.filter((ride) => ride.id !== id))), [rides, storeRides, write]);

  const toggleFavorite = useCallback((id: string) => {
    const next = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
    setFavorites(next);
    write('Die Favoriten konnten nicht gespeichert werden.', () => saveFavorites(next));
  }, [favorites, write]);

  const storeImported = useCallback((next: Workout[]) => {
    setImported(next);
    write('Die importierten Workouts konnten nicht gespeichert werden.', () => saveImportedWorkouts(next));
  }, [write]);

  const importWorkouts = useCallback((files: Array<{ name: string; text: string }>) => {
    const added: Workout[] = [];
    const messages: string[] = [];
    files.forEach((file, index) => {
      const result = parseZwo(file.text);
      if (!result.ok) {
        messages.push(`${file.name}: ${result.error}`);
        return;
      }
      added.push(createWorkout({
        id: `import-${Date.now()}-${index}`,
        title: result.name ?? file.name.replace(/\.zwo$/i, ''),
        steps: result.steps,
        origin: 'imported',
        source: result.author ? { author: result.author } : undefined,
      }));
      messages.push(...result.notes.map((note) => `${file.name}: ${note}`));
    });
    if (added.length) storeImported([...added, ...imported]);
    return { added, messages };
  }, [imported, storeImported]);

  const removeWorkout = useCallback((id: string) => {
    storeImported(imported.filter((workout) => workout.id !== id));
    if (favorites.includes(id)) toggleFavorite(id);
  }, [favorites, imported, storeImported, toggleFavorite]);

  const reset = useCallback(() => {
    clearRides();
    clearUserSettings();
    clearLibrary();
    setSettings(defaultUserSettings);
    setIsSetUp(false);
    setRides([]);
    setFavorites([]);
    setImported([]);
    setProblems([]);
  }, []);

  const toJson = useCallback(() => JSON.stringify({ exportedAt: new Date().toISOString(), settings, favorites, importedWorkouts: imported, rides }, null, 1), [favorites, imported, rides, settings]);

  return useMemo(() => ({
    settings, isSetUp, rides, favorites, workouts, problems,
    updateSettings, addRide, deleteRide, toggleFavorite, importWorkouts, removeWorkout, reset, toJson,
    dismissProblems: () => setProblems([]),
  }), [settings, isSetUp, rides, favorites, workouts, problems, updateSettings, addRide, deleteRide, toggleFavorite, importWorkouts, removeWorkout, reset, toJson]);
}

export type AppData = ReturnType<typeof useAppData>;
