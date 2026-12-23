import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const { bestEffort, normalizedPower, trainingStress } = await import('@/domain/power-metrics');
const { createWorkout, groupSteps } = await import('@/domain/workout');
const { gradeAt, nextSpeed, routeFacts } = await import('@/domain/physics');
const { adjustHeartRateWatts, initialHeartRateWatts } = await import('@/domain/heart-rate-control');
const engine = await import('@/domain/ride-engine');
const history = await import('@/domain/history');
const load = await import('@/domain/training-load');
const { parseZwo } = await import('@/domain/zwo');
const { rideToTcx } = await import('@/domain/tcx');
const ftms = await import('@/trainers/ftms');
const { catalogWorkouts } = await import('@/features/workouts/catalog');
const { heartRatePrograms } = await import('@/domain/heart-rate-programs');
const { keepCopy, setAside } = await import('@/state/stored-data');
const { normalizeSettings } = await import('@/profile/user-settings');

const rider = { ftp: 200, maxHeartRate: 190, weightKg: 75 };
const steps = [
  { kind: 'Warm-up', seconds: 60, powerLow: 0.5, powerHigh: 0.7 },
  { kind: 'Steady', seconds: 120, powerLow: 1, powerHigh: 1 },
  { kind: 'Cool-down', seconds: 60, powerLow: 0.6, powerHigh: 0.4 },
];
const plan = { kind: 'workout', id: 'w', title: 'Test', focus: 'threshold', steps };
const drive = (ride, seconds, metrics) => {
  for (let index = 0; index < seconds; index += 1) ride = engine.advanceSecond(ride, typeof metrics === 'function' ? metrics(ride) : metrics);
  return ride;
};
const steady = { power: 200, cadence: 90, heartRate: 140 };

let quota = Infinity;
beforeEach(() => {
  const data = new Map();
  quota = Infinity;
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      if (value.length > quota) throw new DOMException('exceeded the quota', 'QuotaExceededError');
      data.set(key, value);
    },
    removeItem: (key) => data.delete(key),
  };
});

test('normalized power equals the average for steady riding and exceeds it for intervals', () => {
  assert.equal(Math.round(normalizedPower(Array(3600).fill(200))), 200);
  const intervals = Array.from({ length: 3600 }, (_, second) => (second % 240 < 120 ? 300 : 100));
  assert.ok(normalizedPower(intervals) > 230);
  assert.equal(Math.round(trainingStress(3600, 200, 200)), 100);
});

test('best effort finds the hardest window', () => {
  assert.equal(bestEffort([100, 100, 300, 300, 100], 2), 300);
  assert.equal(bestEffort([100], 2), null);
});

test('workouts are classified by training dose, not by a label', () => {
  const build = (work) => createWorkout({ id: 'x', origin: 'catalog', steps: [steps[0], ...work, steps[2]] });
  const repeat = (count, seconds, power) => Array.from({ length: count }, () => [
    { kind: 'Steady', seconds, powerLow: power, powerHigh: power },
    { kind: 'Steady', seconds: 180, powerLow: 0.5, powerHigh: 0.5 },
  ]).flat();
  assert.equal(build(repeat(2, 1200, 0.9)).title, 'Sweet Spot 2 × 20 min');
  assert.equal(build(repeat(5, 180, 1.15)).summary, '5 × 3 min bei 115 %');
  assert.equal(build(repeat(5, 180, 1.15)).focus, 'vo2max');
  assert.equal(build(repeat(1, 1800, 0.65)).focus, 'endurance');
  assert.equal(build(repeat(1, 1200, 0.5)).focus, 'recovery');
});

test('every catalog workout is rideable and consistent', () => {
  assert.ok(catalogWorkouts.length > 300);
  assert.equal(new Set(catalogWorkouts.map((workout) => workout.id)).size, catalogWorkouts.length);
  catalogWorkouts.forEach((workout) => {
    assert.ok(workout.tss > 0 && workout.difficulty >= 1 && workout.difficulty <= 5, workout.id);
    workout.steps.forEach((step) => assert.ok(step.seconds > 0 && step.powerLow >= 0.2 && step.powerHigh <= 3, workout.id));
  });
});

test('virtual speed is realistic', () => {
  let flat = 0;
  let climb = 0;
  for (let second = 0; second < 600; second += 1) {
    flat = nextSpeed(flat, 200, 0, 75);
    climb = nextSpeed(climb, 200, 0.08, 75);
  }
  assert.ok(flat * 3.6 > 32 && flat * 3.6 < 37, `${flat * 3.6}`);
  assert.ok(climb * 3.6 > 8 && climb * 3.6 < 11, `${climb * 3.6}`);
  assert.equal(gradeAt([[0, 0], [1, 50], [2, 50]], 500), 0.05);
  assert.equal(gradeAt([[0, 0], [1, 50], [2, 50]], 1500), 0);
});

test('a workout runs through its steps, records actual lap power and finishes', () => {
  let ride = engine.createRide(plan, rider);
  assert.equal(engine.targetWatts(ride), 100);
  ride = drive(ride, 60, { ...steady, power: 120 });
  assert.equal(engine.targetWatts(ride), 200);
  ride = drive(ride, 120, { ...steady, power: 210 });
  ride = drive(ride, 60, { ...steady, power: 90 });
  assert.equal(ride.status, 'finished');
  const result = history.toRide(ride);
  assert.equal(result.seconds, 240);
  assert.equal(result.completed, true);
  assert.deepEqual(result.laps.map((lap) => [lap.name, lap.seconds, lap.averagePower, lap.targetWatts]), [['Einrollen', 60, 120, 120], ['Schwelle', 120, 210, 200], ['Ausrollen', 60, 90, 100]]);
  assert.equal(result.kilojoules, Math.round((60 * 120 + 120 * 210 + 60 * 90) / 1000));
});

test('pause stops recording and eases the trainer, skip and intensity change the plan', () => {
  let ride = engine.pauseRide(engine.createRide(plan, rider), 'user');
  assert.equal(engine.rideSeconds(drive(ride, 10, steady)), 0);
  assert.deepEqual(engine.trainerCommand(ride), { type: 'ease' });
  ride = engine.changeIntensity(engine.skipStep(engine.resumeRide(ride)), -0.1);
  assert.equal(engine.targetWatts(ride), 180);
  assert.equal(ride.laps.length, 1);
  ride = engine.skipStep(engine.skipStep(ride));
  assert.equal(ride.status, 'finished');
});

test('routes use the gradient and end at the finish line', () => {
  let ride = engine.createRide({ kind: 'route', id: 'r', title: 'R', profile: [[0, 0], [0.5, 25], [1, 25]] }, rider);
  assert.deepEqual(engine.trainerCommand(ride), { type: 'sim', grade: 0.05 });
  ride = drive(ride, 600, steady);
  assert.equal(ride.status, 'finished');
  assert.equal(ride.meters, 1000);
});

test('heart rate control reaches the zone for different riders without overshooting', () => {
  const step = { name: 'Zone 2', seconds: 1800, low: 0.6, high: 0.7 };
  for (const gain of [0.4, 0.5, 0.62]) {
    let watts = initialHeartRateWatts(step, 200);
    let heartRate = 80;
    const readings = [];
    for (let second = 0; second < 1800; second += 1) {
      const settled = 190 * (0.4 + (gain * watts) / 200);
      heartRate += (settled - heartRate) / 45;
      readings.push(Math.round(heartRate));
      watts = adjustHeartRateWatts({ watts, step, stepElapsed: second, history: readings.slice(-25), ftp: 200, maxHeartRate: 190 });
    }
    const late = readings.slice(900);
    assert.ok(late.every((value) => value >= 113 && value <= 134), `gain ${gain}: ${Math.min(...late)}-${Math.max(...late)}`);
    assert.ok(Math.max(...readings) <= 138, `gain ${gain}: overshoot ${Math.max(...readings)}`);
  }
  const lost = adjustHeartRateWatts({ watts: 180, step, stepElapsed: 100, history: [130, 0, 0, 0, 0, 0], ftp: 200, maxHeartRate: 190 });
  assert.equal(lost, 100);
});

test('rides are stored, restored after a crash and thinned when the storage is full', () => {
  const ride = drive(engine.createRide({ kind: 'free', title: 'Frei' }, rider), 90, steady);
  history.saveActiveRide(ride);
  assert.equal(history.loadActiveRide().pauseReason, 'recovered');
  const older = { ...history.toRide(ride), id: 'a', startedAt: '2026-01-01T10:00:00.000Z' };
  const newer = { ...history.toRide(ride), id: 'b', startedAt: '2026-02-01T10:00:00.000Z' };
  assert.equal(history.saveRides([older, newer]).removedCurves, 0);
  assert.equal(history.loadRides(200).rides.length, 2);
  quota = JSON.stringify([newer]).length + 600;
  const thinned = history.saveRides([older, newer]);
  assert.equal(thinned.removedCurves, 1);
  assert.deepEqual(thinned.rides.map((item) => [item.id, item.samples === null]), [['b', false], ['a', true]]);
  quota = 10;
  assert.throws(() => history.saveRides([older, newer]));
});

test('rides from the old app version are kept and recalculated', () => {
  const samples = Array.from({ length: 120 }, (_, index) => ({ elapsedSeconds: index * 5, power: index < 60 ? 100 : 300, heartRate: 0, cadence: 90, speed: 30 }));
  localStorage.setItem('ride-your-bike:completed-rides', JSON.stringify([{ id: 'old', title: 'Alt', subtitle: 'Intervalle', startedAt: '2026-08-01T10:00:00.000Z', durationSeconds: 600, distanceKm: 5, samples, intervals: [] }]));
  const [ride] = history.loadRides(200).rides;
  assert.equal(ride.averagePower, 200);
  assert.ok(ride.normalizedPower > 230);
  assert.equal(ride.averageHeartRate, null);
});

test('FTP suggestions need a 20-minute effort and never go down', () => {
  const at = (power, focus) => history.toRide({ ...drive(engine.createRide({ kind: 'free', title: 'F' }, rider), 1300, { ...steady, power }), plan: { ...plan, focus }, status: 'finished' });
  assert.equal(history.suggestFtp(at(240, 'threshold'), 200), 228);
  assert.equal(history.suggestFtp(at(180, 'threshold'), 200), null);
  const tests = catalogWorkouts.filter((workout) => workout.focus === 'test');
  assert.ok(tests.length > 0);
  for (const { id, title, focus, steps: testSteps } of tests) {
    const ride = drive(engine.createRide({ kind: 'workout', id, title, focus, steps: testSteps }, rider), 6000, (current) => ({ ...steady, power: engine.targetWatts(current) }));
    assert.equal(ride.status, 'finished');
    assert.equal(history.suggestFtp(history.toRide(ride), 200), null, id);
  }
});

test('without a pulse no interval change raises the power', () => {
  for (const { title, steps: programSteps } of heartRatePrograms) {
    const start = () => engine.createRide({ kind: 'heartRate', id: 'h', title, steps: programSteps }, rider);
    const total = engine.planSeconds(start().plan);
    let ride = drive(start(), 300, { ...steady, heartRate: 120 });
    ride = drive(ride, 10, { ...steady, heartRate: undefined });
    while (engine.rideSeconds(ride) < total - 1) {
      assert.ok(engine.targetWatts(ride) <= 100, `${title} ${engine.rideSeconds(ride)} s: ${engine.targetWatts(ride)} W`);
      ride = drive(ride, 1, { ...steady, heartRate: undefined });
    }
    assert.ok(engine.targetWatts(engine.skipStep(drive(start(), 60, { ...steady, heartRate: undefined }))) <= 100);
  }
  const norwegian = heartRatePrograms.find(({ steps: list }) => list.some((step) => step.high > 0.85));
  const ride = drive(engine.createRide({ kind: 'heartRate', id: 'h', title: 'N', steps: norwegian.steps }, rider), 60, { ...steady, heartRate: 120 });
  assert.ok(engine.targetWatts(engine.skipStep(ride)) > 100);
});

test('short timer gaps are caught up, sleep is not part of the ride', () => {
  assert.deepEqual(engine.takeSeconds(1000, 1900), { seconds: 0, clock: 1000 });
  assert.deepEqual(engine.takeSeconds(1000, 4500), { seconds: 3, clock: 4000 });
  assert.deepEqual(engine.takeSeconds(1000, 301000), { seconds: 0, clock: 301000 });
});

test('a pause by the rider replaces an automatic pause', () => {
  const lost = engine.pauseRide(engine.createRide(plan, rider), 'disconnected');
  assert.equal(engine.pauseRide(lost, 'user').pauseReason, 'user');
  assert.equal(engine.pauseRide(engine.pauseRide(lost, 'user'), 'disconnected').pauseReason, 'user');
});

test('damaged rides are reported and kept, good ones stay', () => {
  const good = history.toRide(drive(engine.createRide({ kind: 'free', title: 'F' }, rider), 90, steady));
  const broken = { ...good, id: 'x', samples: { ...good.samples, power: [1] } };
  localStorage.setItem(history.RIDES_KEY, JSON.stringify([good, broken, null]));
  const { rides, damaged } = history.loadRides(200);
  assert.deepEqual(rides.map((ride) => ride.id), [good.id]);
  assert.deepEqual(damaged.map((entry) => entry?.id ?? null), ['x', null]);
  const first = keepCopy('k', 'a');
  assert.equal(first.isNew, true);
  assert.equal(keepCopy('k', 'a').isNew, false);
  assert.notEqual(keepCopy('k', 'b').copyKey, first.copyKey);
  assert.equal(localStorage.getItem(first.copyKey), 'a');
});

test('an unreadable active ride fails loudly and survives as a copy', () => {
  localStorage.setItem(history.ACTIVE_KEY, '{"plan":{}}');
  assert.throws(() => history.loadActiveRide());
  const copyKey = setAside(history.ACTIVE_KEY);
  assert.equal(localStorage.getItem(copyKey), '{"plan":{}}');
  assert.equal(history.loadActiveRide(), null);
});

test('recommendations follow the recent load', () => {
  const now = new Date(2026, 5, 15, 18);
  const ride = (age, extra) => ({ id: `${age}`, startedAt: new Date(2026, 5, 15 - age, 9).toISOString(), seconds: 3600, tss: 50, distanceKm: 30, intensityFactor: 0.7, completed: true, focus: 'endurance', laps: [], bests: {}, ...extra });
  const hard = { focus: 'vo2max', intensityFactor: 0.9, tss: 80 };
  assert.deepEqual(load.chooseFocus([], now).focuses, ['endurance', 'tempo']);
  assert.deepEqual(load.chooseFocus([ride(0, hard)], now).focuses, ['recovery']);
  assert.equal(load.chooseFocus([ride(1, hard), ride(4)], now).focuses[0], 'endurance');
  assert.equal(load.chooseFocus([ride(12)], now).maxDifficulty, 2);
  assert.deepEqual(load.chooseFocus([ride(2), ride(4), ride(5, hard)], now).focuses, ['sweetSpot']);
  for (const minutes of [30, 45, 60, 90]) {
    const pick = load.recommendWorkout(catalogWorkouts, [], minutes, 0, now).workout;
    assert.ok(pick.difficulty <= 2 && Math.abs(pick.seconds / 60 - minutes) <= 10, `${minutes}: ${pick.title} ${pick.seconds / 60}`);
  }
  const first = load.recommendWorkout(catalogWorkouts, [], 45, 0, now).workout.id;
  assert.notEqual(load.recommendWorkout(catalogWorkouts, [], 45, 1, now).workout.id, first);
});

test('training load matches the exponential model', () => {
  const now = new Date(2026, 5, 15);
  const rides = Array.from({ length: 200 }, (_, age) => ({ startedAt: new Date(2026, 5, 15 - age, 9).toISOString(), tss: 50, seconds: 1, distanceKm: 1 }));
  const state = load.getTrainingLoad(rides, now);
  assert.equal(state.fitness, 50);
  assert.equal(state.form, 0);
});

test('.zwo files are imported and bad files are rejected', () => {
  const file = (body) => `<workout_file><author>A &amp; B</author><name>Mein Plan</name><workout>${body}</workout></workout_file>`;
  const result = parseZwo(file('<Warmup Duration="300" PowerLow="0.4" PowerHigh="0.7"><textevent message="hi"/></Warmup><IntervalsT Repeat="3" OnDuration="60" OffDuration="30" OnPower="1.2" OffPower="0.5"/><FreeRide Duration="60"/><Cooldown Duration="300" PowerLow="0.7" PowerHigh="0.4"/>'));
  assert.equal(result.ok, true);
  assert.equal(result.name, 'Mein Plan');
  assert.equal(result.author, 'A & B');
  assert.equal(result.steps.length, 9);
  assert.equal(result.notes.length, 1);
  assert.equal(parseZwo('<html/>').ok, false);
  assert.equal(parseZwo(file('<SteadyState Duration="60" Power="abc"/>')).ok, false);
  assert.equal(parseZwo(file('')).ok, false);
  assert.equal(parseZwo(file('<SteadyState Duration="0.1" Power="0.8"/>')).ok, false);
});

test('TCX export contains power, heart rate and the total distance', () => {
  const ride = history.toRide(drive(engine.createRide({ kind: 'free', title: 'A & B' }, rider), 90, steady));
  const xml = rideToTcx(ride);
  assert.equal(xml.match(/<Trackpoint>/g).length, 91);
  const points = [...xml.matchAll(/<Trackpoint><Time>([^<]+)<\/Time><DistanceMeters>([\d.]+)/g)];
  assert.deepEqual([Date.parse(points[0][1]) - Date.parse(ride.startedAt), Number(points[0][2])], [0, 0]);
  assert.equal(Date.parse(points.at(-1)[1]) - Date.parse(ride.startedAt), 90_000);
  assert.match(xml, /<Watts>200<\/Watts>/);
  assert.match(xml, /A &amp; B/);
  const last = Number([...xml.matchAll(/<DistanceMeters>([\d.]+)</g)].at(-1)[1]);
  assert.ok(Math.abs(last - ride.distanceKm * 1000) < 1);
});

test('FTMS packets are decoded and encoded', () => {
  const view = (...bytes) => new DataView(Uint8Array.from(bytes).buffer);
  assert.deepEqual(ftms.parseIndoorBikeData(view(0x44, 0x02, 0, 0, 180, 0, 250, 0, 140)), { cadence: 90, power: 250, heartRate: 140 });
  assert.deepEqual(ftms.parseIndoorBikeData(view(0x44, 0x00, 0, 0, 180, 0)), { cadence: 90 });
  assert.equal(ftms.parseHeartRate(view(0, 0)), undefined);
  assert.equal(ftms.parseHeartRate(view(1, 0x2c, 1)), 300);
  assert.deepEqual([...ftms.encodeTargetPower(300)], [0x05, 0x2c, 0x01]);
  assert.deepEqual([...ftms.encodeSimulation(-0.05)], [0x11, 0, 0, 0x0c, 0xfe, 40, 51]);
  assert.deepEqual(ftms.parseTargetFeatures(view(0, 0, 0, 0, 0x08, 0x20, 0, 0)), { erg: true, simulation: true });
  assert.deepEqual(ftms.parseControlResponse(view(0x80, 0x05, 0x01)), { request: 5, success: true });
});

test('old settings gain defaults for new fields', () => {
  assert.deepEqual(normalizeSettings({ ftp: 260, maxHeartRate: 999 }), { ftp: 260, maxHeartRate: 240, weightKg: 75, distanceUnit: 'km', keepScreenAwake: true, sounds: true });
});

test('repeated steps are folded into groups', () => {
  const on = { kind: 'Steady', seconds: 180, powerLow: 1.1, powerHigh: 1.1 };
  const off = { kind: 'Steady', seconds: 120, powerLow: 0.5, powerHigh: 0.5 };
  const groups = groupSteps([steps[0], on, off, on, off, on, off, on]);
  assert.deepEqual(groups.map((group) => [group.count, group.steps.length]), [[1, 1], [3, 2], [1, 1]]);
  catalogWorkouts.forEach((workout) => {
    const unfolded = groupSteps(workout.steps).flatMap((group) => Array.from({ length: group.count }, () => group.steps).flat());
    assert.deepEqual(unfolded, workout.steps);
  });
});

test('route facts match the simulated profile', () => {
  const facts = routeFacts([[0, 100], [1, 150], [2, 120], [3, 130]]);
  assert.deepEqual(facts, { distanceKm: 3, climbMeters: 60, maxGrade: 0.05 });
});
