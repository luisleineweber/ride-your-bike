export type WorkoutResultStatus = 'completed' | 'aborted' | 'incomplete' | 'error';

export type RideSample = {
  elapsedSeconds: number;
  power: number;
  heartRate: number;
  cadence: number;
  speed: number;
};

export type RideInterval = {
  id: string;
  name: string;
  type: 'warmup' | 'steady' | 'interval' | 'recovery';
  durationSeconds: number;
  averagePower: number;
};

export type CompletedRide = {
  id: string;
  title: string;
  subtitle: string;
  startedAt: string;
  durationSeconds: number;
  distanceKm: number;
  averagePower: number;
  normalizedPower: number;
  maxPower: number;
  averageHeartRate: number;
  maxHeartRate: number;
  averageCadence: number;
  calories: number;
  status: WorkoutResultStatus;
  samples: RideSample[];
  intervals: RideInterval[];
};

const sample = (elapsedSeconds: number, power: number, heartRate: number, cadence: number, speed: number): RideSample => ({
  elapsedSeconds,
  power,
  heartRate,
  cadence,
  speed,
});

const dateAt = (monthOffset: number, day: number, hour: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + monthOffset, day, hour, 0, 0, 0).toISOString();
};

const demoRides: CompletedRide[] = [
  {
    id: 'ride-base-builder', title: 'Base Builder', subtitle: 'Grundlage', startedAt: dateAt(0, 15, 7), durationSeconds: 2520, distanceKm: 20.6,
    averagePower: 168, normalizedPower: 174, maxPower: 246, averageHeartRate: 142, maxHeartRate: 158, averageCadence: 89, calories: 438, status: 'completed',
    samples: [sample(0, 112, 111, 82, 22.4), sample(240, 126, 123, 86, 24.2), sample(480, 164, 136, 89, 27.4), sample(720, 174, 141, 91, 28.8), sample(960, 181, 146, 92, 29.6), sample(1200, 160, 143, 87, 27.1), sample(1440, 188, 149, 94, 30.8), sample(1680, 196, 153, 95, 31.5), sample(1920, 171, 146, 90, 28.9), sample(2160, 154, 140, 86, 26.6), sample(2400, 120, 132, 81, 22.9)],
    intervals: [{ id: 'warmup', name: 'Warm-up', type: 'warmup', durationSeconds: 480, averagePower: 126 }, { id: 'base-one', name: 'Grundlage', type: 'steady', durationSeconds: 720, averagePower: 174 }, { id: 'tempo', name: 'Tempo', type: 'interval', durationSeconds: 720, averagePower: 188 }, { id: 'cooldown', name: 'Cool-down', type: 'recovery', durationSeconds: 600, averagePower: 146 }],
  },
  {
    id: 'ride-free-ride', title: 'Freie Fahrt', subtitle: 'Endurance', startedAt: dateAt(0, 11, 18), durationSeconds: 2280, distanceKm: 18.3,
    averagePower: 154, normalizedPower: 159, maxPower: 221, averageHeartRate: 136, maxHeartRate: 151, averageCadence: 87, calories: 371, status: 'completed',
    samples: [sample(0, 104, 108, 80, 21.6), sample(240, 138, 121, 85, 25), sample(480, 151, 130, 87, 26.7), sample(720, 159, 136, 89, 27.5), sample(960, 147, 138, 86, 25.9), sample(1200, 166, 142, 90, 28.4), sample(1440, 158, 145, 89, 27.2), sample(1680, 174, 148, 91, 29.1), sample(1920, 143, 139, 84, 25), sample(2160, 112, 130, 80, 22)],
    intervals: [{ id: 'free-start', name: 'Einrollen', type: 'warmup', durationSeconds: 420, averagePower: 122 }, { id: 'free-main', name: 'Freie Fahrt', type: 'steady', durationSeconds: 1320, averagePower: 158 }, { id: 'free-end', name: 'Ausrollen', type: 'recovery', durationSeconds: 540, averagePower: 126 }],
  },
  {
    id: 'ride-sweet-spot', title: 'Sweet Spot 3 × 8', subtitle: 'Intervalle', startedAt: dateAt(-1, 21, 8), durationSeconds: 3120, distanceKm: 25.1,
    averagePower: 181, normalizedPower: 198, maxPower: 292, averageHeartRate: 149, maxHeartRate: 171, averageCadence: 91, calories: 562, status: 'completed',
    samples: [sample(0, 118, 112, 82, 22.8), sample(300, 156, 132, 88, 26.6), sample(600, 214, 150, 94, 34), sample(900, 226, 158, 96, 35.3), sample(1200, 132, 144, 83, 24), sample(1500, 238, 161, 97, 36.8), sample(1800, 247, 166, 98, 38.2), sample(2100, 139, 149, 84, 25), sample(2400, 228, 164, 95, 35.4), sample(2700, 244, 169, 97, 37.9), sample(3000, 120, 143, 80, 22.5)],
    intervals: [{ id: 'sweet-warmup', name: 'Warm-up', type: 'warmup', durationSeconds: 720, averagePower: 137 }, { id: 'sweet-one', name: 'Sweet Spot 1', type: 'interval', durationSeconds: 480, averagePower: 220 }, { id: 'sweet-two', name: 'Sweet Spot 2', type: 'interval', durationSeconds: 480, averagePower: 231 }, { id: 'sweet-three', name: 'Sweet Spot 3', type: 'interval', durationSeconds: 480, averagePower: 236 }, { id: 'sweet-cooldown', name: 'Cool-down', type: 'recovery', durationSeconds: 960, averagePower: 142 }],
  },
  {
    id: 'ride-recovery', title: 'Recovery Spin', subtitle: 'Regeneration', startedAt: dateAt(-2, 9, 17), durationSeconds: 1740, distanceKm: 13.8,
    averagePower: 119, normalizedPower: 122, maxPower: 160, averageHeartRate: 118, maxHeartRate: 129, averageCadence: 83, calories: 224, status: 'completed',
    samples: [sample(0, 92, 101, 77, 18.2), sample(240, 112, 110, 82, 21.4), sample(480, 124, 116, 85, 23.3), sample(720, 118, 119, 84, 22.8), sample(960, 130, 123, 87, 24), sample(1200, 121, 124, 84, 22.9), sample(1440, 110, 119, 81, 21), sample(1680, 92, 110, 77, 18)],
    intervals: [{ id: 'recovery-spin', name: 'Lockere Fahrt', type: 'steady', durationSeconds: 1320, averagePower: 121 }, { id: 'recovery-end', name: 'Ausrollen', type: 'recovery', durationSeconds: 420, averagePower: 98 }],
  },
  {
    id: 'ride-aborted-example', title: 'Abgebrochenes Training', subtitle: 'Nicht abgeschlossen', startedAt: dateAt(-1, 27, 19), durationSeconds: 420, distanceKm: 3.1,
    averagePower: 141, normalizedPower: 148, maxPower: 190, averageHeartRate: 128, maxHeartRate: 141, averageCadence: 84, calories: 58, status: 'aborted', samples: [], intervals: [],
  },
];

export function getCompletedRides(source: CompletedRide[] = demoRides) {
  return source.filter((ride) => ride.status === 'completed' && ride.durationSeconds >= 600 && ride.samples.length >= 3);
}
