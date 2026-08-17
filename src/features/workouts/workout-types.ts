export type WorkoutCategory = 'Recovery' | 'Endurance' | 'Zone 2' | 'Tempo' | 'Sweet Spot' | 'VO2max' | 'Aerobic' | 'Intervalle' | 'Anaerobic' | 'Neuromuscular' | 'FTP Test' | 'Over-Under' | 'Pyramid' | 'Quick Workouts' | 'Standard Workouts' | 'Long Rides';

export type CatalogWorkout = {
  id: string;
  title: string;
  meta: string;
  categories: WorkoutCategory[];
  color: 'blue' | 'green' | 'red';
  duration: string;
  tss: number;
  intensity: number;
  preview: Array<'blue' | 'green' | 'teal' | 'yellow' | 'orange' | 'red' | 'recovery'>;
  source?: {
    author: string;
    path: string;
    url: string;
  };
};
