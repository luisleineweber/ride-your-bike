export type UserSettings = {
  ftp: number;
  maxHeartRate: number;
  distanceUnit: 'km' | 'mi';
  timeFormat: '24h' | '12h';
  location: string;
  autoLocation: boolean;
  keepScreenAwake: boolean;
};

export const defaultUserSettings: UserSettings = {
  ftp: 200,
  maxHeartRate: 190,
  distanceUnit: 'km',
  timeFormat: '24h',
  location: 'Berlin, Deutschland',
  autoLocation: true,
  keepScreenAwake: true,
};

const storageKey = 'ride-your-bike:user-settings';

export function loadUserSettings(): UserSettings {
  try {
    const stored = globalThis.localStorage?.getItem(storageKey);
    if (!stored) {
      return defaultUserSettings;
    }

    const parsed = JSON.parse(stored) as Partial<UserSettings>;
    return {
      ftp: clampNumber(parsed.ftp ?? defaultUserSettings.ftp, 50, 500, defaultUserSettings.ftp),
      maxHeartRate: clampNumber(parsed.maxHeartRate ?? defaultUserSettings.maxHeartRate, 100, 240, defaultUserSettings.maxHeartRate),
      distanceUnit: parsed.distanceUnit === 'mi' ? 'mi' : defaultUserSettings.distanceUnit,
      timeFormat: parsed.timeFormat === '12h' ? '12h' : defaultUserSettings.timeFormat,
      location: typeof parsed.location === 'string' && parsed.location.trim() ? parsed.location : defaultUserSettings.location,
      autoLocation: parsed.autoLocation ?? defaultUserSettings.autoLocation,
      keepScreenAwake: parsed.keepScreenAwake ?? defaultUserSettings.keepScreenAwake,
    };
  } catch {
    return defaultUserSettings;
  }
}

export function saveUserSettings(settings: UserSettings) {
  try {
    globalThis.localStorage?.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // Native targets without localStorage keep the settings in app state.
  }
}

export function clampNumber(value: number, min: number, max: number, fallback: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

export function percentToWatts(percent: number, ftp: number) {
  return Math.round((percent / 100) * ftp);
}

export function wattsToPercent(watts: number, ftp: number) {
  return Math.round((watts / ftp) * 100);
}
