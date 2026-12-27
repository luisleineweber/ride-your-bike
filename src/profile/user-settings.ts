export type UserSettings = {
  ftp: number;
  maxHeartRate: number;
  weightKg: number;
  distanceUnit: 'km' | 'mi';
  keepScreenAwake: boolean;
  sounds: boolean;
};

export const settingLimits = {
  ftp: { min: 50, max: 500 },
  maxHeartRate: { min: 100, max: 240 },
  weightKg: { min: 30, max: 200 },
} as const;

export const defaultUserSettings: UserSettings = { ftp: 200, maxHeartRate: 190, weightKg: 75, distanceUnit: 'km', keepScreenAwake: true, sounds: true };

export const SETTINGS_KEY = 'ride-your-bike:user-settings';

function clampSetting(key: keyof typeof settingLimits, value: unknown) {
  const { min, max } = settingLimits[key];
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : defaultUserSettings[key];
}

export function normalizeSettings(input: Partial<UserSettings>): UserSettings {
  return {
    ftp: clampSetting('ftp', input.ftp),
    maxHeartRate: clampSetting('maxHeartRate', input.maxHeartRate),
    weightKg: clampSetting('weightKg', input.weightKg),
    distanceUnit: input.distanceUnit === 'mi' ? 'mi' : 'km',
    keepScreenAwake: input.keepScreenAwake ?? true,
    sounds: input.sounds ?? true,
  };
}

export function loadUserSettings(): UserSettings {
  const stored = globalThis.localStorage?.getItem(SETTINGS_KEY);
  return stored ? normalizeSettings(JSON.parse(stored) as Partial<UserSettings>) : defaultUserSettings;
}

export const hasStoredSettings = () => Boolean(globalThis.localStorage?.getItem(SETTINGS_KEY));

export function saveUserSettings(settings: UserSettings) {
  globalThis.localStorage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function clearUserSettings() {
  globalThis.localStorage?.removeItem(SETTINGS_KEY);
}
