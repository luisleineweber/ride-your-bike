export type PowerZone = { id: number; name: string; min: number; max: number };

/** Coggan zones as fractions of FTP. `max` is exclusive. */
export const powerZones: PowerZone[] = [
  { id: 1, name: 'Erholung', min: 0, max: 0.56 },
  { id: 2, name: 'Ausdauer', min: 0.56, max: 0.76 },
  { id: 3, name: 'Tempo', min: 0.76, max: 0.91 },
  { id: 4, name: 'Schwelle', min: 0.91, max: 1.06 },
  { id: 5, name: 'VO2max', min: 1.06, max: 1.21 },
  { id: 6, name: 'Anaerob', min: 1.21, max: 1.51 },
  { id: 7, name: 'Sprint', min: 1.51, max: Infinity },
];

export function getPowerZone(fraction: number) {
  return powerZones.find((zone) => fraction < zone.max) ?? powerZones[powerZones.length - 1];
}

/** Heart rate zones as fractions of the maximum heart rate. */
export const heartRateZones = [
  { id: 1, name: 'Sehr locker', min: 0.5, max: 0.6 },
  { id: 2, name: 'Grundlage', min: 0.6, max: 0.7 },
  { id: 3, name: 'Tempo', min: 0.7, max: 0.8 },
  { id: 4, name: 'Schwelle', min: 0.8, max: 0.9 },
  { id: 5, name: 'Maximal', min: 0.9, max: 1 },
];
