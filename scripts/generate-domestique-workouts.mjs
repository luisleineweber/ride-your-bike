import fs from 'node:fs';
import path from 'node:path';

const sourceRoot = path.resolve(process.argv[2] ?? 'C:/Users/llein/AppData/Local/Temp/domestique-877c1bd4556246a8b0e542f296064a80');
const outputPath = path.resolve(process.argv[3] ?? 'src/features/workouts/domestique-workouts.ts');
const workoutRoot = path.join(sourceRoot, 'workouts');
const factsRoot = JSON.parse(fs.readFileSync(path.join(workoutRoot, '.workout_facts.json'), 'utf8')).facts;
const zones = ['blue', 'green', 'teal', 'yellow', 'orange', 'red', 'recovery'];

function attrs(text) {
  return Object.fromEntries([...text.matchAll(/([A-Za-z]+)="([^"]*)"/g)].map((match) => [match[1], Number.isNaN(Number(match[2])) ? match[2] : Number(match[2])]));
}

function decodeXml(text) {
  return text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

function phasePower(phase) {
  if (phase.low !== undefined && phase.high !== undefined) return (phase.low + phase.high) / 2;
  return phase.power;
}

function phaseStep(phase) {
  const powerLow = Number.isFinite(phase.low) ? phase.low : phase.power;
  const powerHigh = Number.isFinite(phase.high) ? phase.high : phase.power;
  return {
    kind: phase.kind,
    seconds: phase.duration,
    powerLow,
    powerHigh,
  };
}

function previewZone(step) {
  const power = step.kind === 'Sprint' ? step.powerHigh : (step.powerLow + step.powerHigh) / 2;
  if (power <= 0.6) return 'recovery';
  if (power <= 0.72) return 'green';
  if (power <= 0.88) return 'teal';
  if (power <= 1.04) return 'yellow';
  if (power <= 1.18) return 'orange';
  return 'red';
}

function parseWorkout(xml, fallbackDuration) {
  const phases = [];
  const powers = [];
  const tags = /<(Warmup|Cooldown|SteadyState|Ramp|IntervalsT|FreeRide)\b([^>]*)\/?\s*>/g;
  let match;
  while ((match = tags.exec(xml))) {
    const type = match[1];
    const data = attrs(match[2]);
    if (type === 'IntervalsT') {
      const repeat = Math.max(1, Number(data.Repeat) || 1);
      const on = Math.max(1, Number(data.OnDuration) || 1);
      const off = Math.max(1, Number(data.OffDuration) || 1);
      const onPower = Number(data.OnPower) || 0.8;
      const offPower = Number(data.OffPower) || 0.55;
      const onKind = on <= 60 && onPower >= 1.2 ? 'Sprint' : 'Steady';
      for (let repeatIndex = 0; repeatIndex < repeat; repeatIndex += 1) {
        phases.push({ duration: on, power: onPower, low: onPower, high: onPower, kind: onKind });
        phases.push({ duration: off, power: offPower, low: offPower, high: offPower, kind: 'Steady' });
      }
      powers.push(onPower, offPower);
      continue;
    }
    const duration = Math.max(1, Number(data.Duration) || fallbackDuration);
    const low = Number(data.PowerLow);
    const high = Number(data.PowerHigh);
    const power = Number(data.Power);
    const steadyKind = duration <= 60 && Number.isFinite(power) && power >= 1.2 ? 'Sprint' : 'Steady';
    const phase = type === 'FreeRide'
      ? { duration, power: 0.65, kind: 'Steady' }
      : type === 'Warmup' || type === 'Cooldown' || type === 'Ramp'
        ? { duration, low: Number.isFinite(low) ? low : 0.5, high: Number.isFinite(high) ? high : 0.7, power: Number.isFinite(power) ? power : 0.6, kind: type === 'Warmup' ? 'Warm-up' : type === 'Cooldown' ? 'Cool-down' : 'Ramp' }
        : { duration, power: Number.isFinite(power) ? power : 0.6, low: Number.isFinite(power) ? power : 0.6, high: Number.isFinite(power) ? power : 0.6, kind: steadyKind };
    phases.push(phase);
    powers.push(phasePower(phase));
    if (Number.isFinite(phase.low)) powers.push(phase.low, phase.high);
  }

  if (phases.length === 0) phases.push({ duration: fallbackDuration, power: 0.65, kind: 'Steady' });
  const totalDuration = phases.reduce((sum, phase) => sum + phase.duration, 0);
  const sourceSteps = phases.map(phaseStep);
  return { preview: sourceSteps.map(previewZone), powers, sourceSteps, totalDuration };
}

function familyFor(fileName) {
  const family = fileName.split('_')[0];
  if (family === 'sweet' || family === 'sweetspot') return 'sweet spot';
  return family;
}

function getCategories(fileName, duration, maxPower, ifValue, sourceSteps) {
  const family = familyFor(fileName);
  const categories = [];
  const averagePower = sourceSteps.reduce((sum, step) => sum + ((step.powerLow + step.powerHigh) / 2) * step.seconds, 0) / Math.max(1, sourceSteps.reduce((sum, step) => sum + step.seconds, 0));
  const hasSprint = sourceSteps.some((step) => step.kind === 'Sprint');
  const hasRepeatedWork = sourceSteps.filter((step) => ((step.powerLow + step.powerHigh) / 2) >= 0.88).length >= 2;
  const easySession = averagePower < 0.68 && ifValue < 0.75 && !hasRepeatedWork && !hasSprint;

  if (hasSprint || family === 'sprints' || family === 'neuromuscular') categories.push('Neuromuscular', 'Intervalle');
  else if (family === 'recovery' || easySession) categories.push('Recovery');
  else if (family === 'z2' || family === 'endurance' || family === 'workout') categories.push('Endurance', 'Aerobic');
  else if (family === 'tempo') categories.push('Tempo');
  else if (family === 'threshold') {
    categories.push('Threshold');
    if (maxPower <= 0.95) categories.push('Sweet Spot');
    if (hasRepeatedWork) categories.push('Intervalle');
  } else if (family === 'sweet spot') categories.push('Sweet Spot', 'Intervalle');
  else if (family === 'over') categories.push('Over-Under', 'Sweet Spot', 'Intervalle');
  else if (family === 'vo2' || family === 'vo2max') categories.push('VO2max', 'Intervalle');
  else if (family === 'anaerobic') categories.push('Anaerobic', 'Intervalle');
  else if (family === 'ftp') categories.push('FTP Test');
  else if (family === 'intervals') categories.push('Intervalle');
  else if (family === 'pyramid') categories.push('Pyramid', 'Intervalle');
  else if (family === 'supra') categories.push(maxPower >= 1.1 || ifValue >= 0.86 ? 'VO2max' : maxPower >= 0.88 ? 'Threshold' : 'Endurance', 'Intervalle');
  else categories.push(maxPower > 1.05 ? 'Intervalle' : 'Endurance');
  if (categories.includes('Endurance') && maxPower <= 0.8) categories.push('Zone 2');
  if (duration <= 30) categories.push('Quick Workouts');
  else if (duration <= 60) categories.push('Standard Workouts');
  else categories.push('Long Rides');
  return [...new Set(categories)];
}

function intensityFrom(ifValue, maxPower, sourceSteps) {
  if (sourceSteps.some((step) => step.kind === 'Sprint')) return 5;
  if (ifValue < 0.55) return 1;
  if (ifValue < 0.75) return 2;
  if (ifValue < 0.88) return 3;
  if (ifValue < 0.98 && maxPower < 1.3) return 4;
  return 5;
}

function number(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

const files = fs.readdirSync(workoutRoot).filter((fileName) => fileName.endsWith('.zwo')).sort();
const records = files.map((fileName) => {
  const xml = fs.readFileSync(path.join(workoutRoot, fileName), 'utf8');
  const facts = factsRoot[fileName] ?? {};
  const duration = Math.max(1, Math.round(number(facts.dur_s, 1800) / 60));
  const parsed = parseWorkout(xml, duration * 60);
  const powers = parsed.powers.filter((power) => Number.isFinite(power) && power > 0);
  const minPower = Math.max(0.25, Math.min(...powers, 0.5));
  const maxPower = Math.max(0.6, Math.max(...powers, 0.8));
  const nameMatch = xml.match(/<name>([\s\S]*?)<\/name>/);
  const title = decodeXml(nameMatch?.[1]?.trim() || path.basename(fileName, '.zwo'));
  const sourceSteps = parsed.sourceSteps;
  const ifValue = number(facts.if, 0.7);
  const categories = getCategories(fileName, duration, maxPower, ifValue, sourceSteps);
  const intensity = intensityFrom(ifValue, maxPower, sourceSteps);
  return {
    id: `domestique-${path.basename(fileName, '.zwo').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}`,
    title,
    meta: `${duration} min - ${Math.round(minPower * 100)}-${Math.round(maxPower * 100)} % FTP - Domestique Library`,
    categories,
    color: intensity >= 4 ? 'red' : intensity >= 3 ? 'blue' : 'green',
    duration: `${duration} min`,
    tss: Math.round(number(facts.tss, duration * intensity) * 10) / 10,
    intensity,
    preview: parsed.preview,
    sourceSteps,
    source: {
      author: 'Domestique Library',
      path: `workouts/${fileName}`,
      url: `https://github.com/platypus45/domestique/blob/main/workouts/${fileName}`,
    },
  };
});

const familyTargets = {
  threshold: 35,
  tempo: 28,
  endurance: 25,
  sweet: 25,
  over: 24,
  vo2max: 24,
  recovery: 24,
  anaerobic: 22,
  neuromuscular: 20,
  vo2: 16,
  sprints: 10,
  sweetspot: 10,
  z2: 10,
  ftp: 8,
  intervals: 6,
  pyramid: 4,
  supra: 5,
  workout: 4,
};

function sourceFamily(record) {
  return record.source.path.split('/').pop().split('_')[0];
}

function sourcePowerRange(record) {
  return record.meta.match(/(\d+)-(\d+) % FTP/).slice(1).map(Number);
}

function preferCanonicalRecord(current, candidate) {
  const currentIsVariant = /_v\d+\.zwo$/.test(current.source.path);
  const candidateIsVariant = /_v\d+\.zwo$/.test(candidate.source.path);
  return currentIsVariant && !candidateIsVariant ? candidate : current;
}

function selectDistinctWorkouts(allRecords) {
  const canonicalRecords = new Map();
  for (const record of allRecords) {
    const [minPower, maxPower] = sourcePowerRange(record);
    const signature = [sourceFamily(record), Number.parseInt(record.duration, 10), minPower, maxPower, record.preview.join('')].join('|');
    canonicalRecords.set(signature, preferCanonicalRecord(canonicalRecords.get(signature) ?? record, record));
  }

  const recordsByFamily = new Map();
  for (const record of canonicalRecords.values()) {
    const family = sourceFamily(record);
    recordsByFamily.set(family, [...(recordsByFamily.get(family) ?? []), record]);
  }

  const selected = [];
  for (const [family, target] of Object.entries(familyTargets)) {
    const candidates = (recordsByFamily.get(family) ?? []).sort((a, b) => {
      const [aMin, aMax] = sourcePowerRange(a);
      const [bMin, bMax] = sourcePowerRange(b);
      return Number.parseInt(a.duration, 10) - Number.parseInt(b.duration, 10)
        || aMin - bMin
        || aMax - bMax
        || a.preview.join('').localeCompare(b.preview.join(''))
        || a.title.localeCompare(b.title);
    });
    if (candidates.length < target) throw new Error(`Not enough distinct workouts for ${family}: ${candidates.length}`);
    for (let index = 0; index < target; index += 1) {
      const candidateIndex = Math.round(index * (candidates.length - 1) / Math.max(1, target - 1));
      selected.push(candidates[candidateIndex]);
    }
  }
  return selected;
}

const selectedRecords = selectDistinctWorkouts(records);

const header = `// Adapted from Domestique's workouts/*.zwo files.\n// Source: https://github.com/platypus45/domestique\n// Copyright 2026 Domestique Contributors. Licensed under Apache-2.0.\n// Ride Your Bike changes: selected 300 distinct records with catalog metadata and preview profiles.\n\nimport type { CatalogWorkout } from './workout-types';\n\nconst domestiqueWorkoutData = `;
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${header}${JSON.stringify(JSON.stringify(selectedRecords))};\n\nexport const domestiqueWorkouts = JSON.parse(domestiqueWorkoutData) as CatalogWorkout[];\n`, 'utf8');
console.log(`Generated ${selectedRecords.length} distinct Domestique workouts from ${records.length} source workouts at ${outputPath}`);
