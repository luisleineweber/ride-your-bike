import { structuredWorkoutDefinitions } from '@/domain/structured-workouts';
import { createWorkout, type Workout } from '@/domain/workout';
import { domestiqueWorkouts } from './domestique-workouts';

/** Titles, focus, TSS and difficulty come from the steps. The labels of the sources are not reliable. */
export const catalogWorkouts: Workout[] = [
  ...structuredWorkoutDefinitions.map((definition) => createWorkout({
    id: definition.id,
    steps: definition.steps,
    origin: 'catalog',
    source: { author: definition.author, url: definition.sourceUrl },
  })),
  ...domestiqueWorkouts.flatMap((workout) => workout.sourceSteps ? [createWorkout({
    id: workout.id,
    steps: workout.sourceSteps,
    origin: 'catalog',
    isTest: workout.categories.includes('FTP Test'),
    source: { author: workout.source?.author ?? 'Domestique', url: workout.source?.url },
  })] : []),
].sort((a, b) => a.seconds - b.seconds || a.difficulty - b.difficulty);
