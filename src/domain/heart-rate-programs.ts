import type { HeartRateStep } from '@/domain/heart-rate-control';
import { heartRateZones } from '@/domain/zones';

export type HeartRateProgram = { id: string; title: string; description: string; steps: HeartRateStep[] };

const minutes = (value: number) => value * 60;
const warmUp: HeartRateStep = { name: 'Einrollen', seconds: minutes(10), low: 0.55, high: 0.68 };
const coolDown: HeartRateStep = { name: 'Ausrollen', seconds: minutes(5), low: 0.5, high: 0.62 };

export function createZoneProgram(zoneId: number, duration: number): HeartRateProgram {
  const zone = heartRateZones[zoneId - 1];
  return {
    id: `hr-zone-${zoneId}-${duration}`,
    title: `${duration} min in Zone ${zoneId}`,
    description: zone.name,
    steps: [{ name: `Zone ${zoneId}`, seconds: minutes(duration), low: zone.min, high: zone.max }],
  };
}

export const heartRatePrograms: HeartRateProgram[] = [
  {
    id: 'hr-norwegian-4x4',
    title: 'Norwegian 4 × 4',
    description: 'Vier harte Intervalle mit aktiver Erholung',
    steps: [
      warmUp,
      ...[1, 2, 3, 4].flatMap((round): HeartRateStep[] => [
        { name: `Intervall ${round}`, seconds: minutes(4), low: 0.85, high: 0.95 },
        ...(round < 4 ? [{ name: 'Erholung', seconds: minutes(3), low: 0.6, high: 0.7 }] : []),
      ]),
      coolDown,
    ],
  },
  {
    id: 'hr-endurance-60',
    title: 'Ausdauer',
    description: 'Einrollen, 45 Minuten Zone 2, ausrollen',
    steps: [warmUp, { name: 'Zone 2', seconds: minutes(45), low: 0.6, high: 0.7 }, coolDown],
  },
];
