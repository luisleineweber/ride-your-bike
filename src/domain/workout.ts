import { normalizedPower, trainingStress } from '@/domain/power-metrics';
import type { StructuredWorkoutStep } from '@/domain/structured-workouts';

export type WorkoutStep = StructuredWorkoutStep;
export type Focus = 'recovery' | 'endurance' | 'tempo' | 'sweetSpot' | 'threshold' | 'vo2max' | 'anaerobic' | 'test';

export type Workout = {
  id: string;
  title: string;
  /** Main set in words, for example "4 × 6 min bei 98 %". */
  summary: string;
  focus: Focus;
  seconds: number;
  tss: number;
  intensityFactor: number;
  difficulty: number;
  steps: WorkoutStep[];
  origin: 'catalog' | 'imported';
  source?: { author: string; url?: string };
};

export const focusLabels: Record<Focus, string> = {
  recovery: 'Erholung',
  endurance: 'Ausdauer',
  tempo: 'Tempo',
  sweetSpot: 'Sweet Spot',
  threshold: 'Schwelle',
  vo2max: 'VO2max',
  anaerobic: 'Anaerob',
  test: 'FTP-Test',
};

export const focusBenefits: Record<Focus, string> = {
  recovery: 'Lockert die Beine, ohne neue Ermüdung aufzubauen.',
  endurance: 'Baut die aerobe Basis auf. Du solltest dabei sprechen können.',
  tempo: 'Trainiert zügiges Fahren über längere Zeit.',
  sweetSpot: 'Hoher Trainingsreiz knapp unter der Schwelle bei vertretbarer Ermüdung.',
  threshold: 'Hebt die Leistung, die du etwa eine Stunde halten kannst.',
  vo2max: 'Verbessert die maximale Sauerstoffaufnahme. Die Intervalle sind hart.',
  anaerobic: 'Trainiert kurze Spitzen und Antritte deutlich über der Schwelle.',
  test: 'Ermittelt deine aktuelle FTP. Fahr ihn ausgeruht.',
};

export const hardFocuses: Focus[] = ['sweetSpot', 'threshold', 'vo2max', 'anaerobic', 'test'];

/** Power range per training goal and the seconds in it that make a complete session. */
const focusDoses: Array<{ focus: Focus; min: number; max: number; seconds: number }> = [
  { focus: 'anaerobic', min: 1.21, max: Infinity, seconds: 5 * 60 },
  { focus: 'vo2max', min: 1.06, max: 1.21, seconds: 12 * 60 },
  { focus: 'threshold', min: 0.95, max: 1.06, seconds: 22 * 60 },
  { focus: 'sweetSpot', min: 0.88, max: 0.95, seconds: 28 * 60 },
  { focus: 'tempo', min: 0.76, max: 0.88, seconds: 35 * 60 },
];
const MIN_DOSE = 0.3;

export const stepAverage = (step: WorkoutStep) => (step.powerLow + step.powerHigh) / 2;
export const totalSeconds = (steps: Array<{ seconds: number }>) => steps.reduce((sum, step) => sum + step.seconds, 0);

export function powerAt(step: WorkoutStep, elapsed: number) {
  const progress = Math.min(1, Math.max(0, elapsed / Math.max(1, step.seconds)));
  return step.powerLow + (step.powerHigh - step.powerLow) * progress;
}

function toPowerSeries(steps: WorkoutStep[]) {
  return steps.flatMap((step) => Array.from({ length: Math.round(step.seconds) }, (_, second) => powerAt(step, second)));
}

const isWork = (step: WorkoutStep) => step.kind !== 'Warm-up' && step.kind !== 'Cool-down';

/** Picks the goal that receives the largest share of a full training dose. */
export function classifyFocus(steps: WorkoutStep[], intensityFactor: number, tss: number): Focus {
  const work = steps.filter(isWork);
  const [main] = focusDoses
    .map((dose) => ({ focus: dose.focus, share: totalSeconds(work.filter((step) => stepAverage(step) >= dose.min && stepAverage(step) < dose.max)) / dose.seconds }))
    .sort((a, b) => b.share - a.share);
  if (main.share >= MIN_DOSE) return main.focus;
  return intensityFactor < 0.62 && tss <= 40 ? 'recovery' : 'endurance';
}

export function rateDifficulty(intensityFactor: number, tss: number) {
  return Math.min(5, Math.max(1, Math.round(1 + (intensityFactor - 0.6) * 8 + tss / 75)));
}

export function formatStepDuration(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes}:${String(rest).padStart(2, '0')} min` : `${minutes} min`;
}

/** Folds repeated blocks, for example 5 × (3 min hard, 2 min easy). */
export function groupSteps(steps: WorkoutStep[]): Array<{ count: number; steps: WorkoutStep[] }> {
  const isSame = (a?: WorkoutStep, b?: WorkoutStep) => a !== undefined && b !== undefined
    && a.kind === b.kind && a.seconds === b.seconds && a.powerLow === b.powerLow && a.powerHigh === b.powerHigh;
  const groups: Array<{ count: number; steps: WorkoutStep[] }> = [];
  let index = 0;
  while (index < steps.length) {
    let best = { count: 1, length: 1 };
    for (let length = 1; length <= 6; length += 1) {
      let end = index + length;
      while (isSame(steps[end], steps[end - length])) end += 1;
      const count = Math.floor((end - index) / length);
      if (count > 1 && count * length > best.count * best.length) best = { count, length };
    }
    groups.push({ count: best.count, steps: steps.slice(index, index + best.length) });
    index += best.count * best.length;
  }
  return groups;
}

/** The repeated step that carries most of the work for this goal. */
function findMainSet(steps: WorkoutStep[], focus: Focus) {
  const range = focusDoses.find((dose) => dose.focus === focus);
  const groups = new Map<string, { count: number; seconds: number; percent: number; load: number }>();
  steps.filter(isWork).forEach((step) => {
    const power = stepAverage(step);
    if (range && (power < range.min || power >= range.max)) return;
    const percent = Math.round(power * 100);
    const key = `${step.seconds}-${percent}`;
    const group = groups.get(key) ?? { count: 0, seconds: step.seconds, percent, load: 0 };
    group.count += 1;
    group.load += step.seconds * power ** 4;
    groups.set(key, group);
  });
  return [...groups.values()].sort((a, b) => b.load - a.load)[0];
}

export function createWorkout(input: { id: string; steps: WorkoutStep[]; origin: Workout['origin']; title?: string; isTest?: boolean; source?: Workout['source'] }): Workout {
  const seconds = totalSeconds(input.steps);
  const intensityFactor = normalizedPower(toPowerSeries(input.steps));
  const tss = Math.round(trainingStress(seconds, intensityFactor, 1));
  const focus = input.isTest ? 'test' : classifyFocus(input.steps, intensityFactor, tss);
  const main = findMainSet(input.steps, focus);
  const isInterval = focus !== 'recovery' && focus !== 'endurance' && main !== undefined;
  const set = main ? `${main.count > 1 ? `${main.count} × ` : ''}${formatStepDuration(main.seconds)}` : '';
  return {
    id: input.id,
    title: input.title ?? `${focusLabels[focus]} ${isInterval ? set : `${Math.round(seconds / 60)} min`}`,
    summary: isInterval ? `${set} bei ${main.percent} %` : `Im Schnitt ${Math.round(intensityFactor * 100)} %`,
    focus,
    seconds,
    tss,
    intensityFactor,
    difficulty: rateDifficulty(intensityFactor, tss),
    steps: input.steps,
    origin: input.origin,
    source: input.source,
  };
}
