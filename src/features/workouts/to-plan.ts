import type { RidePlan } from '@/domain/ride-engine';
import type { Workout } from '@/domain/workout';

export const toPlan = ({ id, title, focus, steps }: Workout): RidePlan => ({ kind: 'workout', id, title, focus, steps });
