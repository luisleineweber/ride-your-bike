/**
 * Selected workout definitions adapted from
 * https://github.com/phisad/structured-cycling-workouts.
 *
 * Copyright (c) 2026 Free Cycling Workouts Contributors.
 * The source project uses the MIT License. See ATTRIBUTIONS.md.
 */

export type StructuredWorkoutStep = {
  kind: 'Warm-up' | 'Steady' | 'Ramp' | 'Sprint' | 'Cool-down';
  seconds: number;
  powerLow: number;
  powerHigh: number;
};

export type StructuredWorkoutDefinition = {
  id: string;
  title: string;
  description: string;
  author: string;
  sourcePath: string;
  sourceUrl: string;
  categories: string[];
  intensity: number;
  steps: StructuredWorkoutStep[];
};

const sourceBaseUrl = 'https://github.com/phisad/structured-cycling-workouts/blob/main/';

export const structuredWorkoutDefinitions: StructuredWorkoutDefinition[] = [
  {
    id: 'source-recovery-20',
    title: 'Recovery 20min',
    description: 'Easy recovery ride at 55% FTP',
    author: 'Philipp',
    sourcePath: 'workouts/classic-zones/Recovery_20min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/classic-zones/Recovery_20min.zwo`,
    categories: ['Recovery', 'Quick Workouts'],
    intensity: 1,
    steps: [
      { kind: 'Warm-up', seconds: 180, powerLow: 0.5, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 1020, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Cool-down', seconds: 180, powerLow: 0.55, powerHigh: 0.5 },
    ],
  },
  {
    id: 'source-sweet-spot-30',
    title: 'Sweet Spot 30min',
    description: '3x7min at 90% FTP with 2min recovery',
    author: 'Philipp',
    sourcePath: 'workouts/classic-zones/Sweet_Spot_30min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/classic-zones/Sweet_Spot_30min.zwo`,
    categories: ['Sweet Spot', 'Intervalle', 'Quick Workouts'],
    intensity: 3,
    steps: [
      { kind: 'Warm-up', seconds: 240, powerLow: 0.5, powerHigh: 0.7 },
      { kind: 'Steady', seconds: 420, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 420, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 420, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Cool-down', seconds: 240, powerLow: 0.7, powerHigh: 0.5 },
    ],
  },
  {
    id: 'source-vo2max-30',
    title: 'VO2max 30min',
    description: '4x3min at 115% FTP with 2min recovery',
    author: 'Philipp',
    sourcePath: 'workouts/classic-zones/VO2max_30min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/classic-zones/VO2max_30min.zwo`,
    categories: ['VO2max', 'Intervalle', 'Standard Workouts'],
    intensity: 4,
    steps: [
      { kind: 'Warm-up', seconds: 360, powerLow: 0.5, powerHigh: 0.75 },
      { kind: 'Steady', seconds: 180, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 120, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 180, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 120, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 180, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 120, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 180, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Cool-down', seconds: 360, powerLow: 0.75, powerHigh: 0.5 },
    ],
  },
  {
    id: 'source-ftp-over-under-35',
    title: 'FTP Over-Under 35min',
    description: '4x5min over-under: 2min at 90%, 2min at 105%, 1min at 90%',
    author: 'Philipp - SYSTM Style',
    sourcePath: 'workouts/4dp-style/FTP_Over-Under_35min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/4dp-style/FTP_Over-Under_35min.zwo`,
    categories: ['Sweet Spot', 'Intervalle', 'Standard Workouts'],
    intensity: 4,
    steps: [
      { kind: 'Warm-up', seconds: 420, powerLow: 0.5, powerHigh: 0.75 },
      { kind: 'Steady', seconds: 120, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 1.05, powerHigh: 1.05 },
      { kind: 'Steady', seconds: 60, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 90, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 1.05, powerHigh: 1.05 },
      { kind: 'Steady', seconds: 60, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 90, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 1.05, powerHigh: 1.05 },
      { kind: 'Steady', seconds: 60, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 90, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Steady', seconds: 120, powerLow: 1.05, powerHigh: 1.05 },
      { kind: 'Steady', seconds: 60, powerLow: 0.9, powerHigh: 0.9 },
      { kind: 'Cool-down', seconds: 300, powerLow: 0.75, powerHigh: 0.5 },
    ],
  },
  {
    id: 'source-map-attack-20',
    title: 'MAP Attack 20min',
    description: '4x2min at 115% FTP with 2.5min recovery',
    author: 'Philipp - SYSTM Style',
    sourcePath: 'workouts/4dp-style/MAP_Attack_20min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/4dp-style/MAP_Attack_20min.zwo`,
    categories: ['VO2max', 'Intervalle', 'Quick Workouts'],
    intensity: 4,
    steps: [
      { kind: 'Warm-up', seconds: 300, powerLow: 0.5, powerHigh: 0.75 },
      { kind: 'Steady', seconds: 120, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 150, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 150, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Steady', seconds: 150, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 120, powerLow: 1.15, powerHigh: 1.15 },
      { kind: 'Cool-down', seconds: 300, powerLow: 0.75, powerHigh: 0.5 },
    ],
  },
  {
    id: 'source-ac-breakaway-20',
    title: 'AC Breakaway 20min',
    description: '5x40sec at 140% FTP with 140sec recovery',
    author: 'Philipp - SYSTM Style',
    sourcePath: 'workouts/4dp-style/AC_Breakaway_20min.zwo',
    sourceUrl: `${sourceBaseUrl}workouts/4dp-style/AC_Breakaway_20min.zwo`,
    categories: ['Anaerobic', 'Intervalle', 'Quick Workouts'],
    intensity: 5,
    steps: [
      { kind: 'Warm-up', seconds: 420, powerLow: 0.5, powerHigh: 0.75 },
      { kind: 'Steady', seconds: 40, powerLow: 1.4, powerHigh: 1.4 },
      { kind: 'Steady', seconds: 140, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 40, powerLow: 1.4, powerHigh: 1.4 },
      { kind: 'Steady', seconds: 140, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 40, powerLow: 1.4, powerHigh: 1.4 },
      { kind: 'Steady', seconds: 140, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 40, powerLow: 1.4, powerHigh: 1.4 },
      { kind: 'Steady', seconds: 140, powerLow: 0.55, powerHigh: 0.55 },
      { kind: 'Steady', seconds: 40, powerLow: 1.4, powerHigh: 1.4 },
      { kind: 'Cool-down', seconds: 300, powerLow: 0.75, powerHigh: 0.5 },
    ],
  },
];
