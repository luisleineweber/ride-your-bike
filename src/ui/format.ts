import type { UserSettings } from '@/profile/user-settings';

const KM_PER_MILE = 1.609344;
const pad = (value: number) => String(value).padStart(2, '0');
const decimal = (value: number, digits: number) => value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 5:03 or 1:05:03 */
export function formatClock(seconds: number) {
  const safe = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  return hours ? `${hours}:${pad(minutes)}:${pad(safe % 60)}` : `${minutes}:${pad(safe % 60)}`;
}

/** 45 min or 1:15 h */
export function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}:${pad(minutes % 60)} h`;
}

export function formatDistance(km: number, unit: UserSettings['distanceUnit']) {
  return { value: decimal(unit === 'mi' ? km / KM_PER_MILE : km, 1), unit: unit === 'mi' ? 'mi' : 'km' };
}

export function formatSpeed(kmh: number, unit: UserSettings['distanceUnit']) {
  return { value: decimal(unit === 'mi' ? kmh / KM_PER_MILE : kmh, 1), unit: unit === 'mi' ? 'mph' : 'km/h' };
}

export const formatGrade = (grade: number) => `${decimal(grade * 100, 1)} %`;

const dayFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
const dateTimeFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const monthFormat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

export const formatDay = (iso: string) => dayFormat.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
export const formatMonth = (iso: string) => monthFormat.format(new Date(iso));
