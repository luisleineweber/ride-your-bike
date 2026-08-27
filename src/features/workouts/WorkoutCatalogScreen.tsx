import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { structuredWorkoutDefinitions, type StructuredWorkoutStep } from '@/domain/structured-workouts';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';
import { CategoryIcon } from '@/ui/CategoryIcon';
import { MotionPressable } from '@/ui/MotionPressable';
import { domestiqueWorkouts } from './domestique-workouts';

const intervalPreviewFill = { blue: 'rgba(39, 124, 212, 0.28)', green: 'rgba(43, 181, 91, 0.27)', teal: 'rgba(76, 190, 181, 0.26)', yellow: 'rgba(255, 181, 24, 0.27)', orange: 'rgba(255, 116, 32, 0.25)', red: 'rgba(246, 67, 54, 0.24)', recovery: 'rgba(163, 169, 176, 0.18)' };
const intervalPreviewStroke = { blue: '#277cd4', green: '#2bb55b', teal: '#4cbeb5', yellow: '#ffb518', orange: '#ff7420', red: '#f64336', recovery: '#a3a9b0' };
const intervalPreviewHeights = { blue: 38, green: 52, teal: 43, yellow: 63, orange: 72, red: 79, recovery: 31 };
export type WorkoutCollection = 'structured' | 'heartRate';
export type WorkoutCategory = 'Recovery' | 'Endurance' | 'Zone 2' | 'Tempo' | 'Threshold' | 'Sweet Spot' | 'VO2max' | 'Aerobic' | 'Anaerobic' | 'Neuromuscular' | 'FTP Test' | 'Over-Under' | 'Pyramid' | 'Intervalle' | 'Quick Workouts' | 'Standard Workouts' | 'Long Rides';

export type CatalogWorkout = {
  id: string;
  title: string;
  meta: string;
  categories: string[];
  color: 'blue' | 'green' | 'red';
  duration: string;
  tss: number;
  intensity: number;
  preview: Array<'blue' | 'green' | 'teal' | 'yellow' | 'orange' | 'red' | 'recovery'>;
  powerRange?: [number, number];
  sourceSteps?: StructuredWorkoutStep[];
  source?: {
    author: string;
    path: string;
    url: string;
  };
};

export type WorkoutSegment = {
  id: string;
  type: 'Warm-up' | 'Steady' | 'Ramp-up' | 'Ramp-down' | 'Sprint' | 'Recovery' | 'Cool-down';
  seconds: number;
  targetWatts: number;
};

const segmentLabels: Record<WorkoutSegment['type'], string> = {
  'Warm-up': 'Einrollen',
  Steady: 'Gleichmäßig',
  'Ramp-up': 'Ramp-up',
  'Ramp-down': 'Ramp-down',
  Sprint: 'Sprint',
  Recovery: 'Erholung',
  'Cool-down': 'Ausrollen',
};

const segmentHints: Record<WorkoutSegment['type'], string> = {
  'Warm-up': 'Ruhig einfahren',
  Steady: 'Gleichmäßige Belastung',
  'Ramp-up': 'Leistung steigt kontrolliert',
  'Ramp-down': 'Leistung sinkt kontrolliert',
  Sprint: 'Kurz und maximal beschleunigen',
  Recovery: 'Locker erholen',
  'Cool-down': 'Locker ausfahren',
};

function getWorkoutPowerRange(workout: CatalogWorkout, ftp: number) {
  if (workout.powerRange) {
    const [minPercent, maxPercent] = workout.powerRange;
    return {
      minPercent,
      maxPercent,
      minWatts: Math.round((minPercent / 100) * ftp),
      maxWatts: Math.round((maxPercent / 100) * ftp),
    };
  }

  const match = workout.meta.match(/(\d+)\s*-\s*(\d+)\s*%\s*FTP/);
  const fallbackRanges: Record<number, [number, number]> = {
    1: [50, 60],
    2: [65, 72],
    3: [80, 87],
    4: [88, 100],
    5: [108, 120],
  };
  const [minPercent, maxPercent] = match
    ? [Number(match[1]), Number(match[2])]
    : fallbackRanges[workout.intensity] ?? [50, 60];

  return {
    minPercent,
    maxPercent,
    minWatts: Math.round((minPercent / 100) * ftp),
    maxWatts: Math.round((maxPercent / 100) * ftp),
  };
}

function getSegmentTargetWatts(zone: CatalogWorkout['preview'][number], workout: CatalogWorkout, ftp: number) {
  const range = getWorkoutPowerRange(workout, ftp);
  const zoneRatio: Record<CatalogWorkout['preview'][number], number> = {
    blue: 0.5,
    green: 0.68,
    teal: 0.78,
    yellow: 0.9,
    orange: 1.08,
    red: 1.18,
    recovery: 0.55,
  };
  const percent = range.minPercent + (range.maxPercent - range.minPercent) * zoneRatio[zone];
  return Math.round((percent / 100) * ftp);
}

function getWorkoutSegmentType(step: StructuredWorkoutStep): WorkoutSegment['type'] {
  const averagePower = (step.powerLow + step.powerHigh) / 2;
  if (step.kind === 'Sprint') return 'Sprint';
  if (step.kind === 'Warm-up') return step.powerHigh > step.powerLow ? 'Ramp-up' : 'Warm-up';
  if (step.kind === 'Cool-down') return step.powerHigh < step.powerLow ? 'Ramp-down' : 'Cool-down';
  if (step.kind === 'Ramp') return step.powerHigh >= step.powerLow ? 'Ramp-up' : 'Ramp-down';
  if (averagePower <= 0.6) return 'Recovery';
  if (step.powerLow !== step.powerHigh) return step.powerHigh > step.powerLow ? 'Ramp-up' : 'Ramp-down';
  return 'Steady';
}

type WorkoutPreviewStep = {
  zone: CatalogWorkout['preview'][number];
  seconds: number;
};

function getWorkoutPreviewSteps(workout: CatalogWorkout): WorkoutPreviewStep[] {
  if (workout.sourceSteps) {
    return workout.sourceSteps.map((step) => ({
      zone: getSourcePreviewZone(step),
      seconds: step.seconds,
    }));
  }

  const totalSeconds = Number.parseInt(workout.duration, 10) * 60;
  const weights = workout.preview.map((zone, index) => {
    if (index === 0 || index === workout.preview.length - 1) return 0.08;
    if (zone === 'recovery') return 0.12;
    if (zone === 'red' || zone === 'orange') return 0.06;
    return 0.16;
  });
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  return workout.preview.map((zone, index) => ({
    zone,
    seconds: Math.max(15, Math.round((totalSeconds * weights[index] / weightTotal) / 15) * 15),
  }));
}

export function createWorkoutSegments(workout: CatalogWorkout, ftp: number): WorkoutSegment[] {
  if (workout.sourceSteps) {
    return workout.sourceSteps.map((step, index) => {
      const averagePower = (step.powerLow + step.powerHigh) / 2;

      return {
        id: `${workout.id}-segment-${index}`,
        type: getWorkoutSegmentType(step),
        seconds: step.seconds,
        targetWatts: Math.round(averagePower * ftp),
      };
    });
  }

  const totalSeconds = Number.parseInt(workout.duration, 10) * 60;
  const segmentCount = workout.preview.length;
  const baseSeconds = Math.floor(totalSeconds / segmentCount / 15) * 15;
  const extraSegments = Math.floor((totalSeconds - baseSeconds * segmentCount) / 15);

  return workout.preview.map((zone, index) => {
    const type = index === 0
          ? 'Ramp-up'
        : index === segmentCount - 1
        ? 'Ramp-down'
        : zone === 'recovery'
          ? 'Recovery'
          : zone === 'yellow' || zone === 'orange' || zone === 'red'
            ? 'Steady'
            : 'Steady';

    return {
      id: `${workout.id}-segment-${index}`,
      type,
      seconds: baseSeconds + (index < extraSegments ? 15 : 0),
      targetWatts: getSegmentTargetWatts(zone, workout, ftp),
    };
  });
}

function getIntensityDescription(intensity: number) {
  if (intensity <= 1) return 'Sehr locker und regenerativ';
  if (intensity === 2) return 'Locker bis moderat, ruhige Grundlage';
  if (intensity === 3) return 'Fordernd, aber kontrollierbar';
  if (intensity === 4) return 'Hart, mit kurzen intensiven Abschnitten';
  return 'Sehr hart, volle Konzentration erforderlich';
}

const workoutCategories: WorkoutCategory[] = ['Recovery', 'Endurance', 'Zone 2', 'Tempo', 'Threshold', 'Sweet Spot', 'VO2max', 'Aerobic', 'Anaerobic', 'Neuromuscular', 'FTP Test', 'Over-Under', 'Pyramid', 'Intervalle', 'Quick Workouts', 'Standard Workouts', 'Long Rides'];

const categoryDescriptions: Record<string, string> = {
  Recovery: 'Locker regenerativ',
  Endurance: 'Ruhige Grundlage',
  'Zone 2': 'Kontrolliert in einer engen Zone',
  VO2max: 'Hohe Sauerstoffaufnahme',
  Aerobic: 'Kadenzwechsel und kurze Tempoanteile',
  Anaerobic: 'Kurze Spitzenleistung',
  Neuromuscular: 'Sprints und Explosivkraft',
  'FTP Test': 'Leistungstest für deine FTP',
  'Over-Under': 'Wechsel über und unter der Schwelle',
  Pyramid: 'Stufenförmig auf und ab',
  Tempo: 'Moderate Intensität, mehr Power',
  Threshold: 'Lange Belastung an der Schwelle',
  'Sweet Spot': '88–94 % FTP',
  Intervalle: 'Strukturierte Belastungswechsel',
  'Quick Workouts': 'Bis zu 30 Minuten',
  'Standard Workouts': '30 bis 60 Minuten',
  'Long Rides': 'Mehr als 60 Minuten',
};

// Curated from the public workout groups on What's on Zwift? (duration, stress,
// and session shape), with original titles written for Ride Your Bike.
const curatedStructuredWorkouts: CatalogWorkout[] = [
  { id: 'gentle-re-entry', title: 'Gentle Re-entry', meta: '16 min - 40-60 % FTP - easy spin', categories: ['Recovery', 'Quick Workouts'], color: 'green', duration: '16 min', tss: 8, intensity: 1, preview: ['blue', 'green', 'green', 'blue'] },
  { id: 'easy-spin-ladder', title: 'Easy Spin Ladder', meta: '24 min - 45-65 % FTP - cadence changes', categories: ['Recovery', 'Aerobic', 'Quick Workouts'], color: 'green', duration: '24 min', tss: 15, intensity: 1, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
  { id: 'reset-and-roll', title: 'Reset and Roll', meta: '34 min - 50-75 % FTP - gentle surges', categories: ['Recovery', 'Endurance', 'Standard Workouts'], color: 'green', duration: '34 min', tss: 27, intensity: 1, preview: ['blue', 'green', 'green', 'teal', 'green', 'blue'] },
  { id: 'long-easy-base', title: 'Long Easy Base', meta: '60 min - 45-70 % FTP - steady recovery', categories: ['Recovery', 'Endurance', 'Standard Workouts'], color: 'green', duration: '60 min', tss: 43, intensity: 1, preview: ['blue', 'green', 'green', 'green', 'teal', 'green', 'blue'] },
  { id: 'aerobic-steps', title: 'Aerobic Steps', meta: '50 min - 60-85 % FTP - rising blocks', categories: ['Endurance', 'Aerobic', 'Standard Workouts'], color: 'blue', duration: '50 min', tss: 50, intensity: 2, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'green', 'blue'] },
  { id: 'steady-crest', title: 'Steady Crest', meta: '63 min - 60-80 % FTP - controlled endurance', categories: ['Endurance', 'Zone 2', 'Long Rides'], color: 'blue', duration: '63 min', tss: 53, intensity: 2, preview: ['blue', 'green', 'green', 'teal', 'green', 'teal', 'blue'] },
  { id: 'base-builder', title: 'Base Builder', meta: '69 min - 60-100 % FTP - cadence and threshold', categories: ['Endurance', 'Zone 2', 'Intervalle', 'Long Rides'], color: 'blue', duration: '69 min', tss: 71, intensity: 3, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'yellow', 'blue'] },
  { id: 'long-day-rhythm', title: 'Long-Day Rhythm', meta: '90 min - 60-90 % FTP - progressive endurance', categories: ['Endurance', 'Zone 2', 'Long Rides'], color: 'blue', duration: '90 min', tss: 82, intensity: 2, preview: ['blue', 'green', 'green', 'teal', 'yellow', 'teal', 'green', 'blue'] },
  { id: 'cadence-weave', title: 'Cadence Weave', meta: '47 min - 65-80 % FTP - fast-leg inserts', categories: ['Endurance', 'Aerobic', 'Standard Workouts'], color: 'green', duration: '47 min', tss: 33, intensity: 2, preview: ['blue', 'teal', 'green', 'teal', 'green', 'teal', 'blue'] },
  { id: 'rolling-base', title: 'Rolling Base', meta: '56 min - 55-85 % FTP - rolling efforts', categories: ['Endurance', 'Zone 2', 'Standard Workouts'], color: 'blue', duration: '56 min', tss: 49, intensity: 2, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'green', 'blue'] },
  { id: 'short-sweet-climb', title: 'Short Sweet Climb', meta: '30 min - 80-95 % FTP - compact tempo', categories: ['Tempo', 'Sweet Spot', 'Quick Workouts'], color: 'red', duration: '30 min', tss: 42, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'threshold-steps', title: 'Threshold Steps', meta: '40 min - 85-100 % FTP - stepped intervals', categories: ['Tempo', 'Sweet Spot', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '40 min', tss: 48, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'orange', 'recovery', 'yellow', 'blue'] },
  { id: 'pressure-alternator', title: 'Pressure Alternator', meta: '50 min - 85-105 % FTP - alternating pressure', categories: ['Tempo', 'Sweet Spot', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '50 min', tss: 59, intensity: 3, preview: ['blue', 'green', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'blue'] },
  { id: 'sustained-pressure', title: 'Sustained Pressure', meta: '60 min - 88-100 % FTP - long threshold work', categories: ['Tempo', 'Sweet Spot', 'Long Rides'], color: 'red', duration: '60 min', tss: 65, intensity: 4, preview: ['blue', 'green', 'yellow', 'yellow', 'orange', 'yellow', 'yellow', 'blue'] },
  { id: 'sweet-spot-ramps', title: 'Sweet Spot Ramps', meta: '70 min - 88-102 % FTP - progressive blocks', categories: ['Sweet Spot', 'Intervalle', 'Long Rides'], color: 'red', duration: '70 min', tss: 77, intensity: 4, preview: ['blue', 'green', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'blue'] },
  { id: 'tempo-cadence', title: 'Tempo Cadence', meta: '42 min - 75-95 % FTP - cadence-led tempo', categories: ['Tempo', 'Aerobic', 'Standard Workouts'], color: 'red', duration: '42 min', tss: 49, intensity: 3, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'yellow', 'blue'] },
  { id: 'short-sharp', title: 'Short Sharp', meta: '20 min - 60-130 % FTP - sprint primers', categories: ['VO2max', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '20 min', tss: 29, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'orange', 'recovery', 'red', 'blue'] },
  { id: 'six-bursts', title: 'Six Bursts', meta: '31 min - 50-105 % FTP - repeated accelerations', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '31 min', tss: 37, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'fast-leg-circuit', title: 'Fast-Leg Circuit', meta: '39 min - 50-140 % FTP - neuromuscular bursts', categories: ['Aerobic', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '39 min', tss: 42, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'orange', 'blue'] },
  { id: 'race-openers', title: 'Race Openers', meta: '45 min - 50-130 % FTP - sharp mixed efforts', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '45 min', tss: 57, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'orange', 'blue'] },
  { id: 'power-repeats', title: 'Power Repeats', meta: '52 min - 50-115 % FTP - hard repeats', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '52 min', tss: 58, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'orange', 'recovery', 'red', 'blue'] },
  { id: 'sprint-precision', title: 'Sprint Precision', meta: '59 min - 50-130 % FTP - speed and control', categories: ['Aerobic', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '59 min', tss: 49, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'orange', 'blue'] },
  { id: 'oxygen-ladder', title: 'Oxygen Ladder', meta: '27 min - 50-115 % FTP - short VO2 set', categories: ['VO2max', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '27 min', tss: 37, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'blue'] },
  { id: 'three-minute-oxygen', title: 'Three-Minute Oxygen', meta: '38 min - 50-120 % FTP - sustained VO2 reps', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '38 min', tss: 47, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'microburst-grid', title: 'Microburst Grid', meta: '45 min - 50-120 % FTP - on-off intensity', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '45 min', tss: 52, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'orange', 'blue'] },
  { id: 'climbing-oxygen', title: 'Climbing Oxygen', meta: '51 min - 50-115 % FTP - repeatable climbs', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '51 min', tss: 58, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'deep-oxygen', title: 'Deep Oxygen', meta: '58 min - 50-110 % FTP - full VO2 session', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '58 min', tss: 66, intensity: 5, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'repeat-the-peak', title: 'Repeat the Peak', meta: '69 min - 50-120 % FTP - long intensity blocks', categories: ['VO2max', 'Intervalle', 'Long Rides'], color: 'red', duration: '69 min', tss: 78, intensity: 5, preview: ['blue', 'green', 'red', 'recovery', 'orange', 'recovery', 'red', 'blue'] },
];

function getSourcePreviewZone(step: StructuredWorkoutStep): CatalogWorkout['preview'][number] {
  const power = step.kind === 'Sprint' ? step.powerHigh : (step.powerLow + step.powerHigh) / 2;
  if (power <= 0.6) return 'recovery';
  if (power <= 0.75) return 'green';
  if (power <= 0.85) return 'teal';
  if (power <= 1) return 'yellow';
  if (power <= 1.2) return 'orange';
  return 'red';
}

function getSourcePowerRange(steps: StructuredWorkoutStep[]): [number, number] {
  const values = steps.flatMap((step) => [step.powerLow, step.powerHigh]);
  return [Math.round(Math.min(...values) * 100), Math.round(Math.max(...values) * 100)];
}

function getSourceTss(steps: StructuredWorkoutStep[]) {
  const weightedPowerSeconds = steps.reduce((total, step) => {
    const averagePower = (step.powerLow + step.powerHigh) / 2;
    return total + averagePower ** 2 * step.seconds;
  }, 0);

  return Math.max(1, Math.round((weightedPowerSeconds / 3600) * 100));
}

function getSourceCatalogWorkout(definition: (typeof structuredWorkoutDefinitions)[number]): CatalogWorkout {
  const totalSeconds = definition.steps.reduce((total, step) => total + step.seconds, 0);
  const [minPower, maxPower] = getSourcePowerRange(definition.steps);

  return {
    id: definition.id,
    title: definition.title,
    meta: `${Math.round(totalSeconds / 60)} min - ${minPower}-${maxPower} % FTP - ${definition.description}`,
    categories: definition.categories,
    color: definition.intensity >= 4 ? 'red' : definition.intensity >= 3 ? 'blue' : 'green',
    duration: `${Math.round(totalSeconds / 60)} min`,
    tss: getSourceTss(definition.steps),
    intensity: definition.intensity,
    preview: definition.steps.map(getSourcePreviewZone),
    powerRange: [minPower, maxPower],
    sourceSteps: definition.steps,
    source: {
      author: definition.author,
      path: definition.sourcePath,
      url: definition.sourceUrl,
    },
  };
}

const importedStructuredWorkouts = structuredWorkoutDefinitions.map(getSourceCatalogWorkout);
const structuredWorkouts: CatalogWorkout[] = [...curatedStructuredWorkouts, ...importedStructuredWorkouts, ...domestiqueWorkouts];
const heartRateWorkouts: CatalogWorkout[] = [
  { id: 'heart-rate-recovery', title: 'Herzfrequenz · Recovery', meta: '30 min · Zone 1–2', categories: ['Recovery', 'Quick Workouts'], color: 'green', duration: '30 min', tss: 22, intensity: 1, preview: ['blue', 'green', 'recovery', 'green', 'blue'] },
  { id: 'heart-rate-endurance', title: 'Herzfrequenz · Endurance', meta: '50 min · Zone 2', categories: ['Endurance', 'Zone 2', 'Standard Workouts'], color: 'red', duration: '50 min', tss: 45, intensity: 2, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
];

export function getCatalogWorkout(workoutId: string) {
  return [...structuredWorkouts, ...heartRateWorkouts].find((workout) => workout.id === workoutId);
}

const heartRateZones = [
  { label: 'Zone 1', min: 0.5, max: 0.6 },
  { label: 'Zone 2', min: 0.6, max: 0.7 },
  { label: 'Zone 3', min: 0.7, max: 0.8 },
  { label: 'Zone 4', min: 0.8, max: 0.9 },
  { label: 'Zone 5', min: 0.9, max: 1 },
];

const heartRatePrograms = [
  { title: 'Norwegian 4x4', description: '4 harte Intervalle mit aktiver Erholung' },
  { title: 'Ausdauerfahrt', description: 'Gleichmäßig und kontrolliert in Zone 2' },
];

type CatalogFilter = 'all' | 'favorites' | 'recent';
type CatalogSort = 'relevance' | 'difficulty' | 'duration';

const categoryLabels: Record<WorkoutCategory, string> = {
  Recovery: 'Erholung', Endurance: 'Ausdauer', 'Zone 2': 'Zone 2', Tempo: 'Tempo', Threshold: 'Schwelle', 'Sweet Spot': 'Sweet Spot',
  VO2max: 'VO2max', Aerobic: 'Aerob', Anaerobic: 'Anaerob', Intervalle: 'Intervalle', 'Quick Workouts': 'Kurze Workouts',
  Neuromuscular: 'Neuromuskulär', 'FTP Test': 'FTP-Test', 'Over-Under': 'Over-Under', Pyramid: 'Pyramide',
  'Standard Workouts': 'Standard-Workouts', 'Long Rides': 'Lange Fahrten',
};

function workoutDifficulty(workout: CatalogWorkout) {
  return workout.intensity <= 1 ? 'Leicht' : workout.intensity === 2 ? 'Mittel' : workout.intensity === 3 ? 'Anspruchsvoll' : 'Schwer';
}

function matchesWorkout(workout: CatalogWorkout, query: string) {
  if (!query.trim()) return true;
  const haystack = [workout.title, workout.meta, ...workout.categories.map((category) => categoryLabels[category as WorkoutCategory] ?? category)].join(' ').toLocaleLowerCase();
  return haystack.includes(query.trim().toLocaleLowerCase());
}

function sortWorkouts(workouts: CatalogWorkout[], sort: CatalogSort, recentWorkoutIds: string[]) {
  return [...workouts].sort((a, b) => {
    if (sort === 'difficulty') return a.intensity - b.intensity || a.title.localeCompare(b.title);
    if (sort === 'duration') return Number.parseInt(a.duration, 10) - Number.parseInt(b.duration, 10) || a.title.localeCompare(b.title);
    const recentA = recentWorkoutIds.indexOf(a.id);
    const recentB = recentWorkoutIds.indexOf(b.id);
    return (recentA === -1 ? Number.MAX_SAFE_INTEGER : recentA) - (recentB === -1 ? Number.MAX_SAFE_INTEGER : recentB) || a.title.localeCompare(b.title);
  });
}

export function WorkoutCatalogTabs({ initialCollection = 'structured', onOpenCategory, onOpenWorkout, onOpenSearch, onOpenRoutePicker, favoriteWorkoutIds, onToggleFavorite, recentWorkoutIds, maxHeartRate, onMaxHeartRateChange, heartRateConnected }: { initialCollection?: WorkoutCollection; onOpenCategory: (category: WorkoutCategory) => void; onOpenWorkout: (workoutId: string) => void; onOpenSearch: () => void; onOpenRoutePicker: () => void; favoriteWorkoutIds: string[]; onToggleFavorite: (workoutId: string) => void; recentWorkoutIds: string[]; maxHeartRate: number; onMaxHeartRateChange: (value: number) => void; heartRateConnected: boolean }) {
  const [collection, setCollection] = useState<WorkoutCollection>(initialCollection);
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [sort, setSort] = useState<CatalogSort>('relevance');
  const collectionOptions: Array<{ id: WorkoutCollection; label: string }> = [
    { id: 'structured', label: 'Strukturiert' },
    { id: 'heartRate', label: 'Herzfrequenz' },
  ];
  const filterOptions: Array<{ id: CatalogFilter; label: string }> = [
    { id: 'all', label: 'Alle' },
    { id: 'favorites', label: 'Favoriten' },
    { id: 'recent', label: 'Zuletzt verwendet' },
  ];
  const sortLabels: Record<CatalogSort, string> = { relevance: 'Relevanz', difficulty: 'Schwierigkeit', duration: 'Dauer' };
  const filterWorkouts = (workouts: CatalogWorkout[]) => workouts.filter((workout) => filter === 'all' || (filter === 'favorites' ? favoriteWorkoutIds.includes(workout.id) : recentWorkoutIds.includes(workout.id)));
  const structuredResults = useMemo(() => sortWorkouts(filterWorkouts(structuredWorkouts), sort, recentWorkoutIds), [favoriteWorkoutIds, filter, recentWorkoutIds, sort]);
  const heartRateResults = useMemo(() => sortWorkouts(filterWorkouts(heartRateWorkouts), sort, recentWorkoutIds), [favoriteWorkoutIds, filter, recentWorkoutIds, sort]);
  const showResults = filter !== 'all';
  const cycleSort = () => setSort((current) => current === 'relevance' ? 'difficulty' : current === 'difficulty' ? 'duration' : 'relevance');
  const renderRows = (workouts: CatalogWorkout[]) => workouts.length > 0 ? <View style={styles.catalogList}>{workouts.map((workout) => <CatalogWorkoutRow key={workout.id} workout={workout} onPress={() => onOpenWorkout(workout.id)} isFavorite={favoriteWorkoutIds.includes(workout.id)} onToggleFavorite={() => onToggleFavorite(workout.id)} isRecentlyUsed={recentWorkoutIds.includes(workout.id)} />)}</View> : <View style={styles.catalogEmptyState}><Text style={styles.catalogEmptyTitle}>{filter === 'favorites' ? 'Noch keine Favoriten' : filter === 'recent' ? 'Noch keine zuletzt verwendeten Workouts' : 'Keine Workouts gefunden'}</Text><Text style={styles.catalogEmptyText}>{filter === 'all' ? 'Passe deine Suche an oder wähle eine andere Kategorie.' : 'Workouts erscheinen hier, sobald du sie öffnest oder favorisierst.'}</Text></View>;

  return <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.catalogScreen} showsVerticalScrollIndicator={false}>
    <View style={styles.catalogHeader}><Text style={styles.catalogScreenTitle}>Training</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Pressable accessibilityRole="button" accessibilityLabel="Route auswählen" accessibilityHint="Öffnet die Routensuche" onPress={onOpenRoutePicker} style={[styles.catalogSearchButton, { width: 74, borderRadius: 14 }]}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '900' }}>Route</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Workouts durchsuchen" accessibilityHint="Oeffnet alle Workouts mit Suchleiste" onPress={onOpenSearch} style={styles.catalogSearchButton}><Text style={styles.catalogSearchButtonIcon}>{'\u2315'}</Text></Pressable></View></View>
    <View style={styles.collectionSwitch} accessibilityRole="tablist">{collectionOptions.map((option) => <Pressable key={option.id} onPress={() => setCollection(option.id)} accessibilityRole="tab" accessibilityState={{ selected: collection === option.id }} style={[styles.collectionOption, collection === option.id && styles.collectionOptionSelected]}><Text style={[styles.collectionOptionText, collection === option.id && styles.collectionOptionTextSelected]}>{option.label}</Text></Pressable>)}</View>
    <View style={styles.catalogControls}><View style={styles.catalogFilterRow}>{filterOptions.map((option) => <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: filter === option.id }} onPress={() => setFilter(option.id)} style={[styles.categoryChip, filter === option.id && styles.categoryChipSelected]}><Text style={[styles.categoryChipText, filter === option.id && styles.categoryChipTextSelected]}>{option.label}</Text></Pressable>)}</View><Pressable accessibilityRole="button" accessibilityLabel={`Sortierung: ${sortLabels[sort]}`} onPress={cycleSort} style={styles.catalogSortButton}><Text style={styles.catalogSortText}>Sort: {sortLabels[sort]}</Text></Pressable></View>
    {collection === 'structured' && <View style={styles.catalogSection}><View style={styles.catalogSectionHeader}><View><Text style={styles.catalogSectionTitle}>{showResults ? 'Suchergebnisse' : 'Nach Kategorie filtern'}</Text><Text style={styles.catalogSectionHint}>{showResults ? `${structuredResults.length} Workouts` : `${structuredWorkouts.length} strukturierte Workouts`}</Text></View><Text style={styles.catalogCount}>{showResults ? structuredResults.length : structuredWorkouts.length}</Text></View>{showResults ? renderRows(structuredResults) : <View style={styles.folderList}>{workoutCategories.map((category) => { const count = structuredWorkouts.filter((workout) => workout.categories.includes(category)).length; return <WorkoutFolderRow key={category} category={category} count={count} onPress={() => onOpenCategory(category)} />; })}</View>}</View>}
    {collection === 'heartRate' && <View style={styles.catalogSection}><View style={styles.catalogSectionHeader}><View><Text style={styles.catalogSectionTitle}>Herzfrequenz-Trainings</Text><Text style={styles.catalogSectionHint}>{heartRateResults.length} Workouts nach deinen Zonen</Text></View><Text style={styles.catalogCount}>{heartRateResults.length}</Text></View>{renderRows(heartRateResults)}<HeartRateCollection maxHeartRate={maxHeartRate} onMaxHeartRateChange={onMaxHeartRateChange} heartRateConnected={heartRateConnected} /></View>}
  </ScrollView>;
}


export function WorkoutSearchScreen({ onBack, onOpenWorkout, favoriteWorkoutIds, onToggleFavorite, recentWorkoutIds }: { onBack: () => void; onOpenWorkout: (workoutId: string) => void; favoriteWorkoutIds: string[]; onToggleFavorite: (workoutId: string) => void; recentWorkoutIds: string[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const allWorkouts = useMemo(() => [...structuredWorkouts, ...heartRateWorkouts], []);
  const results = useMemo(() => sortWorkouts(allWorkouts.filter((workout) => matchesWorkout(workout, searchQuery)), 'relevance', recentWorkoutIds), [allWorkouts, recentWorkoutIds, searchQuery]);

  return <View style={[styles.workoutSearchScreen, { flex: 1 }]}>
    <View style={styles.workoutSearchHeader}><Pressable accessibilityRole="button" accessibilityLabel="Zurueck zu Workouts" onPress={onBack} style={styles.intervalBackButton}><Text style={styles.intervalBackIcon}>{'\u2039'}</Text></Pressable><View style={styles.workoutSearchHeaderCopy}><Text style={styles.workoutSearchTitle}>Alle Workouts</Text><Text style={styles.workoutSearchSubtitle}>{allWorkouts.length} Workouts</Text></View></View>
    <View style={styles.catalogSearchWrap}><Text style={styles.catalogSearchIcon}>{'\u2315'}</Text><Text style={styles.catalogSearchLabel}>Suche</Text><TextInput autoFocus accessibilityLabel="Workouts durchsuchen" value={searchQuery} onChangeText={setSearchQuery} style={styles.catalogSearchInput} returnKeyType="search" />{searchQuery ? <Pressable accessibilityRole="button" accessibilityLabel="Suche loeschen" onPress={() => setSearchQuery('')} style={styles.catalogSearchClear}><Text style={styles.catalogSearchClearText}>{'\u00d7'}</Text></Pressable> : null}</View>
    <View style={styles.workoutSearchListHeader}><Text style={styles.workoutSearchListTitle}>Workouts</Text><Text style={styles.workoutSearchListCount}>{results.length}</Text></View>
    {results.length > 0 ? <FlatList style={{ flex: 1 }} data={results} keyExtractor={(workout) => workout.id} contentContainerStyle={styles.catalogList} renderItem={({ item: workout }) => <CatalogWorkoutRow workout={workout} onPress={() => onOpenWorkout(workout.id)} isFavorite={favoriteWorkoutIds.includes(workout.id)} onToggleFavorite={() => onToggleFavorite(workout.id)} isRecentlyUsed={recentWorkoutIds.includes(workout.id)} />} /> : <View style={styles.catalogEmptyState}><Text style={styles.catalogEmptyTitle}>Keine Workouts gefunden</Text><Text style={styles.catalogEmptyText}>Passe deine Suche an.</Text></View>}
  </View>;
}

function HeartRateCollection({ maxHeartRate, onMaxHeartRateChange, heartRateConnected }: { maxHeartRate: number; onMaxHeartRateChange: (value: number) => void; heartRateConnected: boolean }) {
  const [mode, setMode] = useState<'manual' | 'program'>('manual');
  const [selectedZone, setSelectedZone] = useState(1);
  const [selectedProgram, setSelectedProgram] = useState(heartRatePrograms[0].title);
  const [draftMaxHeartRate, setDraftMaxHeartRate] = useState(String(maxHeartRate));
  const parsedMaxHeartRate = Number(draftMaxHeartRate);
  const safeMaxHeartRate = Number.isFinite(parsedMaxHeartRate) ? Math.min(240, Math.max(100, parsedMaxHeartRate)) : maxHeartRate;
  const activeZone = heartRateZones[selectedZone];
  const zoneMin = Math.round(safeMaxHeartRate * activeZone.min);
  const zoneMax = Math.round(safeMaxHeartRate * activeZone.max);

  const commitMaxHeartRate = () => {
    const value = Math.min(240, Math.max(100, Number(draftMaxHeartRate) || maxHeartRate));
    setDraftMaxHeartRate(String(value));
    onMaxHeartRateChange(value);
  };

  return <View style={styles.heartRateCollection}>
    <View style={styles.heartRateMaxRow}><View style={styles.heartRateMaxCopy}><Text style={styles.heartRateLabel}>Maximale Herzfrequenz</Text><Text style={styles.heartRateHint}>Deine Zonen werden direkt daraus berechnet</Text></View><View style={styles.heartRateInputWrap}><TextInput accessibilityLabel="Maximale Herzfrequenz" value={draftMaxHeartRate} onChangeText={(value) => setDraftMaxHeartRate(value.replace(/[^0-9]/g, ''))} onBlur={commitMaxHeartRate} keyboardType="number-pad" style={styles.heartRateInput} maxLength={3} /><Text style={styles.heartRateInputUnit}>bpm</Text></View></View>
    <View style={styles.heartRateModeSwitch} accessibilityRole="tablist"><Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'manual' }} onPress={() => setMode('manual')} style={[styles.heartRateModeOption, mode === 'manual' && styles.heartRateModeOptionSelected]}><Text style={[styles.heartRateModeText, mode === 'manual' && styles.heartRateModeTextSelected]}>Manuelle Zone</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'program' }} onPress={() => setMode('program')} style={[styles.heartRateModeOption, mode === 'program' && styles.heartRateModeOptionSelected]}><Text style={[styles.heartRateModeText, mode === 'program' && styles.heartRateModeTextSelected]}>Programm</Text></Pressable></View>
    {mode === 'manual' ? <View style={styles.heartRateModeContent}><View style={styles.heartRateZoneGrid}>{heartRateZones.map((zone, index) => <Pressable key={zone.label} accessibilityRole="button" accessibilityState={{ selected: selectedZone === index }} onPress={() => setSelectedZone(index)} style={[styles.heartRateZoneOption, selectedZone === index && styles.heartRateZoneOptionSelected]}><Text style={[styles.heartRateZoneLabel, selectedZone === index && styles.heartRateZoneLabelSelected]}>{zone.label}</Text><Text style={[styles.heartRateZoneRange, selectedZone === index && styles.heartRateZoneRangeSelected]}>{Math.round(safeMaxHeartRate * zone.min)}–{Math.round(safeMaxHeartRate * zone.max)}</Text></Pressable>)}</View><View style={styles.heartRateZoneSummary}><Text style={styles.heartRateZoneSummaryLabel}>{activeZone.label}</Text><Text style={styles.heartRateZoneSummaryValue}>{zoneMin}–{zoneMax} bpm</Text></View><HeartRateStartButton label="Start Workout" connected={heartRateConnected} /></View> : <View style={styles.heartRateModeContent}><View style={styles.heartRateProgramList}>{heartRatePrograms.map((program) => <Pressable key={program.title} accessibilityRole="button" accessibilityState={{ selected: selectedProgram === program.title }} onPress={() => setSelectedProgram(program.title)} style={[styles.heartRateProgram, selectedProgram === program.title && styles.heartRateProgramSelected]}><View style={styles.heartRateProgramCopy}><Text style={styles.heartRateProgramTitle}>{program.title}</Text><Text style={styles.heartRateProgramDescription}>{program.description}</Text></View><Text style={styles.heartRateProgramCheck}>{selectedProgram === program.title ? '●' : '○'}</Text></Pressable>)}</View><HeartRateStartButton label={`Starte ${selectedProgram}`} connected={heartRateConnected} /></View>}
  </View>;
}

function HeartRateStartButton({ label, connected }: { label: string; connected: boolean }) {
  return <View style={styles.heartRateStartWrap}><Pressable accessibilityRole="button" accessibilityState={{ disabled: !connected }} disabled={!connected} style={[styles.heartRateStartButton, !connected && styles.heartRateStartButtonDisabled]}><Text style={[styles.heartRateStartText, !connected && styles.heartRateStartTextDisabled]}>{label}</Text><Text style={[styles.heartRateStartArrow, !connected && styles.heartRateStartTextDisabled]}>→</Text></Pressable><Text style={styles.heartRateConnectionHint}>{connected ? 'Herzfrequenzmessgerät verbunden' : 'Verbinde zuerst ein Herzfrequenzmessgerät'}</Text></View>;
}

function CatalogWorkoutRow({ workout, onPress, isFavorite, onToggleFavorite, isRecentlyUsed }: { workout: CatalogWorkout; onPress: () => void; isFavorite: boolean; onToggleFavorite: () => void; isRecentlyUsed: boolean }) {
  return <View style={styles.catalogWorkoutRow}><Pressable accessibilityRole="button" accessibilityLabel={`${workout.title}, ${workout.duration}, ${workoutDifficulty(workout)}`} onPress={onPress} style={styles.catalogWorkoutMain}><View style={[styles.catalogDot, workout.color === 'blue' ? styles.graphBlue : workout.color === 'green' ? styles.graphGreen : styles.graphRed]} /><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>{workout.title}</Text><Text style={styles.catalogMeta}>{workout.meta} · {workoutDifficulty(workout)}{isRecentlyUsed ? ' · Zuletzt verwendet' : ''}</Text><View style={styles.workoutTags}>{workout.categories.slice(0, 3).map((category) => <Text key={category} style={styles.workoutTag}>{categoryLabels[category as WorkoutCategory] ?? category}</Text>)}</View></View><Text style={styles.chevron}>›</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={isFavorite ? `${workout.title} aus Favoriten entfernen` : `${workout.title} favorisieren`} accessibilityState={{ selected: isFavorite }} onPress={onToggleFavorite} style={styles.catalogFavoriteButton}><Text style={[styles.catalogFavoriteText, isFavorite && styles.catalogFavoriteTextSelected]}>{isFavorite ? '★' : '☆'}</Text></Pressable></View>;
}

function WorkoutFolderRow({ category, count, expanded = false, onPress }: { category: WorkoutCategory; count: number; expanded?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${categoryLabels[category]}, ${count} Workouts, Kategorie öffnen`} accessibilityHint="Öffnet die Workouts dieser Kategorie" accessibilityState={{ expanded }} onPress={onPress} style={({ pressed }) => [styles.folderRow, expanded && styles.folderRowExpanded, pressed && styles.folderRowPressed]}><View style={styles.folderIcon}><CategoryIcon category={category} /></View><View style={styles.folderCopy}><Text style={styles.folderTitle}>{categoryLabels[category]}</Text><Text style={styles.folderMeta}>{categoryDescriptions[category]}</Text></View><Text style={styles.folderCount}>{count}</Text><Text style={styles.chevron}>{expanded ? '⌃' : '›'}</Text></Pressable>;
}

export function IntervalSelectionScreen({ category, onBack, onOpenWorkout, favoriteWorkoutIds, onToggleFavorite, recentWorkoutIds }: { category: WorkoutCategory; onBack: () => void; onOpenWorkout: (workoutId: string) => void; favoriteWorkoutIds: string[]; onToggleFavorite: (workoutId: string) => void; recentWorkoutIds: string[] }) {
  const workouts = useMemo(() => structuredWorkouts.filter((workout) => workout.categories.includes(category)), [category]);
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [sort, setSort] = useState<CatalogSort>('relevance');
  const filterOptions: Array<{ id: CatalogFilter; label: string; accessibilityLabel: string }> = [
    { id: 'all', label: 'Alle', accessibilityLabel: 'Alle Workouts anzeigen' },
    { id: 'favorites', label: 'Favoriten', accessibilityLabel: 'Nur Favoriten anzeigen' },
    { id: 'recent', label: 'Zuletzt', accessibilityLabel: 'Zuletzt verwendete Workouts anzeigen' },
  ];
  const sortLabels: Record<CatalogSort, string> = { relevance: 'Relevanz', difficulty: 'Schwierigkeit', duration: 'Dauer' };
  const visibleWorkouts = useMemo(() => {
    const filtered = workouts.filter((workout) => filter === 'all' || (filter === 'favorites' ? favoriteWorkoutIds.includes(workout.id) : recentWorkoutIds.includes(workout.id)));
    return sortWorkouts(filtered, sort, recentWorkoutIds);
  }, [favoriteWorkoutIds, filter, recentWorkoutIds, sort, workouts]);
  const cycleSort = () => setSort((current) => current === 'relevance' ? 'difficulty' : current === 'difficulty' ? 'duration' : 'relevance');
  const emptyTitle = filter === 'favorites' ? 'Noch keine Favoriten' : 'Keine zuletzt verwendeten Workouts';

  return <View style={[styles.intervalScreen, { flex: 1 }]}>
    <View style={styles.intervalHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Zurück zu den Workout-Ordnern" onPress={onBack} style={styles.intervalBackButton}><Text style={styles.intervalBackIcon}>‹</Text></Pressable>
      <View style={styles.intervalHeaderCopy}><Text style={styles.intervalScreenTitle}>{categoryLabels[category]}</Text><Text style={styles.intervalScreenSubtitle}>{visibleWorkouts.length} {visibleWorkouts.length === 1 ? 'Alternative' : 'Alternativen'}</Text></View>
    </View>
    <View style={styles.intervalDivider} />
    <View style={styles.intervalControls}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.intervalFilterScroller} contentContainerStyle={styles.intervalFilterRow}>
        {filterOptions.map((option) => <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={option.accessibilityLabel} accessibilityState={{ selected: filter === option.id }} onPress={() => setFilter(option.id)} style={[styles.intervalFilter, filter === option.id && styles.intervalFilterSelected]}><Text style={[styles.intervalFilterText, filter === option.id && styles.intervalFilterTextSelected]}>{option.label}</Text></Pressable>)}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel={`Sortierung: ${sortLabels[sort]}`} accessibilityHint="Wechselt zwischen Relevanz, Schwierigkeit und Dauer" onPress={cycleSort} style={styles.intervalSortButton}><Text style={styles.intervalSortText}>Sort: {sortLabels[sort]}</Text></Pressable>
    </View>
    <FlatList style={{ flex: 1 }} data={visibleWorkouts} keyExtractor={(workout) => workout.id} contentContainerStyle={styles.intervalList} ListEmptyComponent={<View style={styles.catalogEmptyState}><Text style={styles.catalogEmptyTitle}>{emptyTitle}</Text><Text style={styles.catalogEmptyText}>Setze den Filter auf „Alle“, um alle Workouts zu sehen.</Text></View>} renderItem={({ item: workout }) => <IntervalWorkoutRow workout={workout} onPress={() => onOpenWorkout(workout.id)} isFavorite={favoriteWorkoutIds.includes(workout.id)} onToggleFavorite={() => onToggleFavorite(workout.id)} isRecentlyUsed={recentWorkoutIds.includes(workout.id)} />} />
  </View>;
}

function IntervalWorkoutRow({ workout, onPress, isFavorite, onToggleFavorite, isRecentlyUsed }: { workout: CatalogWorkout; onPress: () => void; isFavorite: boolean; onToggleFavorite: () => void; isRecentlyUsed: boolean }) {
  return <View style={styles.intervalWorkoutRow}><Pressable accessibilityRole="button" accessibilityLabel={`${workout.title}, ${workout.duration}, ${workoutDifficulty(workout)}, TSS ${workout.tss}`} onPress={onPress} style={styles.intervalWorkoutMain}>
    <View style={styles.intervalTitleRow}><Text style={styles.intervalWorkoutTitle}>{workout.title}</Text><Text style={styles.intervalChevron}>›</Text></View>
    <View style={styles.intervalMetaRow}><Text style={styles.intervalMetaIcon}>◷</Text><Text style={styles.intervalMetaText}>{workout.duration}</Text><Text style={styles.intervalMetaDivider}>|</Text><Text style={styles.intervalRating}>{workoutDifficulty(workout)}</Text><Text style={styles.intervalMetaDivider}>|</Text><Text style={styles.intervalMetaText}>TSS {workout.tss}</Text>{isRecentlyUsed ? <Text style={styles.intervalMetaText}>· Zuletzt</Text> : null}</View>
    <View style={styles.intervalPreview}><Text style={styles.ftpGuide}>FTP 230 W</Text><View style={styles.ftpLine} /><View style={styles.intervalBars}>{getWorkoutPreviewSteps(workout).map((step, index) => <View key={`${step.zone}-${index}`} style={[styles.intervalBar, { flex: step.seconds, minWidth: step.seconds <= 60 ? 6 : 8, height: intervalPreviewHeights[step.zone], backgroundColor: intervalPreviewFill[step.zone], borderColor: intervalPreviewStroke[step.zone] }]} />)}</View></View>
  </Pressable><Pressable accessibilityRole="button" accessibilityLabel={isFavorite ? `${workout.title} aus Favoriten entfernen` : `${workout.title} favorisieren`} accessibilityState={{ selected: isFavorite }} onPress={onToggleFavorite} style={styles.intervalFavoriteButton}><Text style={[styles.catalogFavoriteText, isFavorite && styles.catalogFavoriteTextSelected]}>{isFavorite ? '★' : '☆'}</Text></Pressable></View>;
}

export type WorkoutStartState = 'ready' | 'loading' | 'missing-connection' | 'unsupported-control' | 'error';

type WorkoutStartButtonProps = {
  workoutTitle: string;
  state: WorkoutStartState;
  errorMessage?: string;
  onPress: () => void;
};

function getStartButtonCopy(state: WorkoutStartState) {
  if (state === 'loading') return { title: 'Workout wird gestartet', hint: 'Trainer und Sensor werden vorbereitet' };
  if (state === 'missing-connection') return { title: 'Geräte verbinden', hint: 'Trainer und Herzfrequenzsensor werden benötigt' };
  if (state === 'unsupported-control') return { title: 'Steuerung nicht unterstützt', hint: 'Dieser Trainer kann keine Zielwatt annehmen' };
  if (state === 'error') return { title: 'Start nicht möglich', hint: 'Bitte zurückgehen und erneut versuchen' };
  return { title: 'Workout starten', hint: 'Trainer und Herzfrequenzsensor sind bereit' };
}

export function WorkoutStartButton({ workoutTitle, state, errorMessage, onPress }: WorkoutStartButtonProps) {
  const copy = getStartButtonCopy(state);
  const disabled = state !== 'ready' && state !== 'missing-connection';

  return <MotionPressable accessibilityRole="button" accessibilityLabel={`${workoutTitle}: ${copy.title}`} accessibilityState={{ disabled, busy: state === 'loading' }} disabled={disabled} onPress={onPress} style={[styles.workoutStartButton, state === 'missing-connection' && styles.workoutStartButtonMissing, disabled && styles.workoutStartButtonDisabled, state === 'error' && styles.workoutStartButtonError]}>
    <View style={styles.workoutStartButtonCopy}><Text style={[styles.workoutStartButtonText, disabled && styles.workoutStartButtonTextDisabled]}>{copy.title}</Text><Text style={[styles.workoutStartButtonHint, disabled && styles.workoutStartButtonHintDisabled]}>{errorMessage ?? copy.hint}</Text></View>
    <Text style={[styles.workoutStartButtonArrow, disabled && styles.workoutStartButtonTextDisabled]}>{state === 'loading' ? '…' : '→'}</Text>
  </MotionPressable>;
}

function WorkoutDeviceRow({ icon, title, connected, onPress }: { icon: string; title: string; connected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}: ${connected ? 'verbunden und bereit' : 'nicht verbunden'}`} accessibilityHint="Öffnet die Geräteauswahl" onPress={onPress} style={({ pressed }) => [styles.workoutDeviceRow, pressed && styles.workoutDeviceRowPressed]}><View style={[styles.workoutDeviceIcon, !connected && styles.workoutDeviceIconMissing]}><Text style={styles.workoutDeviceIconText}>{icon}</Text></View><View style={styles.workoutDeviceCopy}><Text style={styles.workoutDeviceTitle}>{title}</Text><Text style={styles.workoutDeviceStatus}>{connected ? 'Verbunden und bereit' : 'Nicht verbunden'}</Text></View><Text style={[styles.workoutDeviceState, connected ? styles.workoutDeviceStateReady : styles.workoutDeviceStateMissing]}>{connected ? 'Bereit' : 'Fehlt'}</Text><Text style={styles.workoutDeviceChevron}>›</Text></Pressable>;
}

export function WorkoutDetailScreen({ workoutId, onBack, onOpenDevices, ftp, trainerConnected, heartRateConnected, trainerControlSupported = true, startState = 'ready', startError, onStartWorkout, showStartAction = true, isFavorite: _isFavorite = false, onToggleFavorite: _onToggleFavorite = () => undefined }: { workoutId: string; onBack: () => void; onOpenDevices: () => void; ftp: number; trainerConnected: boolean; heartRateConnected: boolean; trainerControlSupported?: boolean; startState?: WorkoutStartState; startError?: string; onStartWorkout: () => void; showStartAction?: boolean; isFavorite?: boolean; onToggleFavorite?: () => void }) {
  const workout = [...structuredWorkouts, ...heartRateWorkouts].find((item) => item.id === workoutId);
  if (!workout) return null;

  const segments = createWorkoutSegments(workout, ftp);
  const powerRange = getWorkoutPowerRange(workout, ftp);
  const intensityDescription = getIntensityDescription(workout.intensity);
  const segmentSummary = segments.map((segment) => `${segment.type} ${segment.seconds} Sekunden`).join(', ');

  return <View style={styles.workoutDetailScreen}>
    <View style={styles.workoutDetailHeader}><Pressable accessibilityRole="button" accessibilityLabel="Zurück zur Intervallliste" onPress={onBack} style={styles.intervalBackButton}><Text style={styles.intervalBackIcon}>‹</Text></Pressable><Text style={styles.workoutDetailHeaderTitle}>Workout</Text><Pressable accessibilityRole="button" accessibilityLabel={_isFavorite ? 'Workout aus Favoriten entfernen' : 'Workout favorisieren'} accessibilityState={{ selected: _isFavorite }} onPress={_onToggleFavorite} style={styles.catalogFavoriteButton}><Text style={[styles.catalogFavoriteText, _isFavorite && styles.catalogFavoriteTextSelected]}>{_isFavorite ? '★' : '☆'}</Text></Pressable></View>
    <View style={styles.workoutDetailIntro}><Text style={styles.workoutDetailCategory}>{categoryLabels[workout.categories[0] as WorkoutCategory] ?? workout.categories[0]}</Text><Text style={styles.workoutDetailTitle}>{workout.title}</Text><Text style={styles.workoutDetailSubtitle}>{workout.meta.replace(/ - /g, ' · ')}</Text></View>
    <View accessibilityRole="image" accessibilityLabel={`${workout.title} Leistungsprofil. ${segmentSummary}. Ziel ${powerRange.minWatts} bis ${powerRange.maxWatts} Watt bei FTP ${ftp} Watt.`} style={styles.workoutPowerCard}><View style={styles.workoutPowerHeader}><Text style={styles.workoutPowerLabel}>POWER-PROFIL</Text><Text style={styles.workoutPowerFtp}>FTP {ftp} W</Text></View><View style={styles.workoutPowerChart}><Text style={styles.workoutPowerGuide}>Intensität</Text><View style={styles.workoutPowerLine} /><View style={styles.workoutPowerBars}>{getWorkoutPreviewSteps(workout).map((step, index) => <View key={`${step.zone}-${index}`} style={[styles.workoutPowerBar, { flex: step.seconds, minWidth: step.seconds <= 60 ? 8 : 10, height: intervalPreviewHeights[step.zone] * 1.75, backgroundColor: intervalPreviewFill[step.zone], borderColor: intervalPreviewStroke[step.zone] }]} />)}</View><View style={styles.workoutPowerAxis}><Text style={styles.workoutPowerAxisText}>Start</Text><Text style={styles.workoutPowerAxisText}>Workoutverlauf</Text><Text style={styles.workoutPowerAxisText}>Ende</Text></View></View></View>
    {showStartAction && <WorkoutStartButton workoutTitle={workout.title} state={startState} errorMessage={startError} onPress={onStartWorkout} />}
    <View style={styles.workoutTargetSummary}><View style={styles.workoutTargetItem}><Text style={styles.workoutTargetValue}>{powerRange.minWatts}–{powerRange.maxWatts} W</Text><Text style={styles.workoutTargetLabel}>Zielwatt</Text></View><View style={styles.workoutTargetDivider} /><View style={styles.workoutTargetItem}><Text style={styles.workoutTargetValue}>{ftp} W</Text><Text style={styles.workoutTargetLabel}>FTP-Basis</Text></View><View style={styles.workoutTargetDivider} /><View style={[styles.workoutTargetItem, styles.workoutTargetItemWide]}><Text style={styles.workoutTargetValue}>{intensityDescription}</Text><Text style={styles.workoutTargetLabel}>Intensität</Text></View></View>
    <View style={styles.workoutDevicesSection}><View style={styles.workoutSegmentsHeading}><Text style={styles.workoutSegmentsTitle}>Benötigte Geräte</Text><Text style={styles.workoutSegmentsCount}>{trainerConnected && heartRateConnected ? 'Alles bereit' : 'Verbindung fehlt'}</Text></View><View style={styles.workoutDevicesList}><WorkoutDeviceRow icon="⌁" title="Indoor-Trainer" connected={trainerConnected} onPress={onOpenDevices} /><WorkoutDeviceRow icon="♥" title="Herzfrequenzsensor" connected={heartRateConnected} onPress={onOpenDevices} /></View>{!trainerControlSupported && <Text style={styles.workoutDeviceNotice}>Der Trainer liefert Daten, unterstützt aber keine Zielwatt-Steuerung.</Text>}</View>
    <View style={styles.workoutFacts}><View style={styles.workoutFact}><Text style={styles.workoutFactValue}>{workout.duration}</Text><Text style={styles.workoutFactLabel}>Gesamtlänge</Text></View><View style={styles.workoutFactDivider} /><View style={styles.workoutFact}><Text style={styles.workoutFactValue}>{segments.length}</Text><Text style={styles.workoutFactLabel}>Segmente</Text></View><View style={styles.workoutFactDivider} /><View style={styles.workoutFact}><Text style={styles.workoutFactValue}>{workout.source?.author ?? 'Ride Your Bike'}</Text><Text style={styles.workoutFactLabel}>Autor</Text></View></View>
    <View style={styles.workoutSegmentsSection}><View style={styles.workoutSegmentsHeading}><Text style={styles.workoutSegmentsTitle}>Intervalle</Text><Text style={styles.workoutSegmentsCount}>{segments.length} Segmente</Text></View><View style={styles.workoutSegmentsList}>{segments.map((segment, index) => <View key={segment.id} style={styles.workoutSegmentRow}><View style={[styles.workoutSegmentMarker, segment.type === 'Sprint' ? styles.workoutSegmentMarkerSprint : segment.type === 'Ramp-up' || segment.type === 'Ramp-down' ? styles.workoutSegmentMarkerRamp : segment.type === 'Recovery' || segment.type === 'Cool-down' ? styles.workoutSegmentMarkerRecovery : styles.workoutSegmentMarkerSteady]}><Text style={styles.workoutSegmentNumber}>{String(index + 1).padStart(2, '0')}</Text></View><View style={styles.workoutSegmentCopy}><Text style={styles.workoutSegmentType}>{segmentLabels[segment.type]}</Text><Text style={styles.workoutSegmentHint}>{segmentHints[segment.type]}</Text></View><View style={styles.workoutSegmentStats}><Text style={styles.workoutSegmentTarget}>{segment.targetWatts} W</Text><Text style={styles.workoutSegmentDuration}>{segment.seconds} Sek.</Text></View></View>)}</View></View>
  </View>;
}

export function WorkoutPlayerScreen({ workoutId, ftp, metrics, trainerConnected, onSetTargetPower, onExit }: { workoutId: string; ftp: number; metrics: { power: number; cadence: number; speed: number; heartRate?: number }; trainerConnected: boolean; onSetTargetPower: (watts: number) => void | Promise<void>; onExit: () => void }) {
  const workout = [...structuredWorkouts, ...heartRateWorkouts].find((item) => item.id === workoutId);
  const segments = workout ? createWorkoutSegments(workout, ftp) : [];
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const totalSeconds = segments.reduce((total, segment) => total + segment.seconds, 0);
  let remainingForIndex = elapsedSeconds;
  let activeSegmentIndex = 0;
  for (let index = 0; index < segments.length; index += 1) {
    if (remainingForIndex < segments[index].seconds) { activeSegmentIndex = index; break; }
    remainingForIndex -= segments[index].seconds;
    activeSegmentIndex = index;
  }
  const activeSegment = segments[activeSegmentIndex];
  const activeRemainingSeconds = activeSegment ? Math.max(0, activeSegment.seconds - remainingForIndex) : 0;
  const nextSegment = segments[activeSegmentIndex + 1];

  useEffect(() => {
    const timer = setInterval(() => setElapsedSeconds((value) => Math.min(value + 1, totalSeconds)), 1000);
    return () => clearInterval(timer);
  }, [totalSeconds]);
  useEffect(() => { if (activeSegment) void onSetTargetPower(activeSegment.targetWatts); }, [activeSegmentIndex, onSetTargetPower]);

  if (!workout || !activeSegment) return null;
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const progress = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;

  return <View style={styles.workoutPlayerScreen}><View style={styles.workoutPlayerHeader}><Pressable accessibilityRole="button" accessibilityLabel="Workout beenden" onPress={onExit} style={styles.intervalBackButton}><Text style={styles.intervalBackIcon}>‹</Text></Pressable><View style={styles.workoutPlayerHeaderCopy}><Text style={styles.workoutPlayerEyebrow}>WORKOUT LÄUFT</Text><Text style={styles.workoutPlayerTitle}>{workout.title}</Text></View><View style={styles.workoutPlayerStatus}><View style={[styles.workoutPlayerStatusDot, !trainerConnected && styles.workoutPlayerStatusDotMissing]} /><Text style={styles.workoutPlayerStatusText}>{trainerConnected ? 'Trainer' : 'Getrennt'}</Text></View></View><View style={styles.workoutPlayerHero}><Text style={styles.workoutPlayerSegmentLabel}>{segmentLabels[activeSegment.type]}</Text><Text style={styles.workoutPlayerCountdown}>{formatTime(activeRemainingSeconds)}</Text><Text style={styles.workoutPlayerTarget}>Ziel {activeSegment.targetWatts} W</Text><View style={styles.workoutPlayerProgressTrack}><View style={[styles.workoutPlayerProgressFill, { width: `${Math.round(progress * 100)}%` }]} /></View><Text style={styles.workoutPlayerProgressLabel}>{formatTime(elapsedSeconds)} von {formatTime(totalSeconds)}</Text></View><View style={styles.workoutPlayerMetrics}><View style={styles.workoutPlayerMetric}><Text style={styles.workoutPlayerMetricValue}>{Math.round(metrics.power)} W</Text><Text style={styles.workoutPlayerMetricLabel}>Aktuell</Text></View><View style={styles.workoutPlayerMetric}><Text style={styles.workoutPlayerMetricValue}>{Math.round(metrics.cadence)}</Text><Text style={styles.workoutPlayerMetricLabel}>rpm</Text></View><View style={styles.workoutPlayerMetric}><Text style={styles.workoutPlayerMetricValue}>{metrics.heartRate === undefined ? '—' : Math.round(metrics.heartRate)}</Text><Text style={styles.workoutPlayerMetricLabel}>bpm</Text></View></View><View style={styles.workoutPlayerNext}><Text style={styles.workoutPlayerNextLabel}>ALS NÄCHSTES</Text><Text style={styles.workoutPlayerNextTitle}>{nextSegment ? `${segmentLabels[nextSegment.type]} · ${nextSegment.targetWatts} W` : 'Workout abschließen'}</Text><Text style={styles.workoutPlayerNextHint}>{nextSegment ? `${formatTime(nextSegment.seconds)} Belastung` : 'Gleichmäßiges Ausfahren'}</Text></View><MotionPressable accessibilityRole="button" accessibilityLabel="Workout beenden" onPress={onExit} style={styles.workoutPlayerExit}><Text style={styles.workoutPlayerExitText}>Workout beenden</Text></MotionPressable></View>;
}
