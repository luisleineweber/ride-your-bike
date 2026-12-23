import { totalSeconds, type WorkoutStep } from '@/domain/workout';

export type ZwoResult = { ok: true; name?: string; author?: string; steps: WorkoutStep[]; notes: string[] } | { ok: false; error: string };

const unescapeXml = (value: string) => value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
const MAX_SECONDS = 12 * 3600;

/** Reads the subset of Zwift's .zwo format that maps to power targets. */
export function parseZwo(xml: string): ZwoResult {
  const body = xml.replace(/<!--[\s\S]*?-->/g, '').match(/<workout>([\s\S]*?)<\/workout>/i)?.[1];
  if (!body) return { ok: false, error: 'Die Datei enthält kein Workout im .zwo-Format.' };
  const steps: WorkoutStep[] = [];
  const notes = new Set<string>();

  for (const [, tag, rawAttributes] of body.matchAll(/<([A-Za-z]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>/g)) {
    const attributes = new Map([...rawAttributes.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((match) => [match[1].toLowerCase(), match[2] ?? match[3]]));
    const read = (...names: string[]) => {
      for (const name of names) {
        const raw = attributes.get(name.toLowerCase());
        if (raw !== undefined && Number.isFinite(Number(raw))) return Number(raw);
      }
      return undefined;
    };
    const add = (kind: WorkoutStep['kind'], seconds: number | undefined, low: number | undefined, high = low) => {
      const duration = Math.round(seconds ?? 0);
      if (duration < 1 || low === undefined || high === undefined || low < 0 || high < 0 || low > 4 || high > 4) return false;
      steps.push({ kind, seconds: duration, powerLow: low, powerHigh: high });
      return true;
    };
    const duration = read('Duration');
    const steady = read('Power') ?? averageOf(read('PowerLow'), read('PowerHigh'));
    let valid = true;

    // In .zwo files PowerLow is the start and PowerHigh the end, also for Cooldown.
    if (/^warmup$/i.test(tag)) valid = add('Warm-up', duration, read('PowerLow', 'Power'), read('PowerHigh', 'Power'));
    else if (/^cooldown$/i.test(tag)) valid = add('Cool-down', duration, read('PowerLow', 'Power'), read('PowerHigh', 'Power'));
    else if (/^ramp$/i.test(tag)) valid = add('Ramp', duration, read('PowerLow'), read('PowerHigh'));
    else if (/^steadystate$/i.test(tag)) valid = add('Steady', duration, steady);
    else if (/^intervalst$/i.test(tag)) {
      const repeat = Math.round(read('Repeat') ?? 1);
      if (repeat < 1 || repeat > 200) return { ok: false, error: 'Die Anzahl der Wiederholungen ist ungültig.' };
      for (let index = 0; index < repeat && valid; index += 1) {
        valid = add('Steady', read('OnDuration'), read('OnPower') ?? averageOf(read('PowerOnLow'), read('PowerOnHigh')))
          && add('Steady', read('OffDuration'), read('OffPower') ?? averageOf(read('PowerOffLow'), read('PowerOffHigh')));
      }
    } else if (/^freeride$/i.test(tag)) {
      valid = add('Steady', duration, 0.6);
      notes.add('Freie Abschnitte fährst du mit 60 % FTP.');
    } else if (/^maxeffort$/i.test(tag)) {
      valid = add('Sprint', duration, 1.5);
      notes.add('Maximalsprints fährst du mit 150 % FTP.');
    } else if (!/^textevent$/i.test(tag)) notes.add(`Der Abschnitt „${tag}“ wird nicht unterstützt und fehlt.`);
    if (!valid) return { ok: false, error: `Der Abschnitt „${tag}“ hat keine gültige Dauer oder Leistung.` };
  }

  if (!steps.length) return { ok: false, error: 'Das Workout enthält keine Abschnitte mit Leistungsziel.' };
  if (totalSeconds(steps) > MAX_SECONDS) return { ok: false, error: 'Das Workout ist länger als 12 Stunden.' };
  const text = (tag: string) => {
    const value = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'))?.[1];
    return value ? unescapeXml(value) || undefined : undefined;
  };
  return { ok: true, name: text('name'), author: text('author'), steps, notes: [...notes] };
}

function averageOf(low?: number, high?: number) {
  return low === undefined || high === undefined ? undefined : (low + high) / 2;
}
