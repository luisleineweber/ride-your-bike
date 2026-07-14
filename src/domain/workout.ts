export type WorkoutInterval = {
  id: string;
  name: string;
  durationSeconds: number;
  targetPower: number;
};

export const demoWorkout: WorkoutInterval[] = [
  {
    id: 'warmup',
    name: 'Warm-up',
    durationSeconds: 300,
    targetPower: 120,
  },
  {
    id: 'tempo',
    name: 'Tempo',
    durationSeconds: 480,
    targetPower: 190,
  },
  {
    id: 'recovery',
    name: 'Recovery',
    durationSeconds: 180,
    targetPower: 110,
  },
];
