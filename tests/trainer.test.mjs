import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const { DeviceManager } = await import('@/trainers/device-manager');

const ERG = 1 << 3;
const SIM = 1 << 13;
const ACK_DELAY = 40;
const settle = async () => { for (let index = 0; index < 60; index += 1) await Promise.resolve(); };
/** Advances the clock in small steps, so promises between timers can run. */
const pass = async (ms) => {
  for (let index = 0; index < ms; index += 10) {
    mock.timers.tick(10);
    await settle();
  }
};

class Characteristic extends EventTarget {
  startNotifications = async () => {};
  emit(...bytes) {
    this.value = new DataView(Uint8Array.from(bytes).buffer);
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }
}

function createTrainer(features) {
  const bike = new Characteristic();
  const feature = new Characteristic();
  const control = new Characteristic();
  const trainer = { bike, control, targets: [], reply: 1, hangs: false, connects: 0 };
  feature.readValue = async () => { const view = new DataView(new ArrayBuffer(8)); view.setUint32(4, features, true); return view; };
  control.writeValueWithResponse = async (bytes) => {
    if (trainer.hangs) return new Promise(() => {});
    if (bytes[0] === 0x05) trainer.targets.push(`${bytes[1] | (bytes[2] << 8)} W`);
    if (bytes[0] === 0x11) trainer.targets.push(`${new DataView(bytes.buffer).getInt16(3, true) / 100} %`);
    const { reply } = trainer;
    if (reply) setTimeout(() => control.emit(0x80, bytes[0], reply), ACK_DELAY);
  };
  const device = new EventTarget();
  device.name = 'Trainer';
  device.gatt = {
    connected: false,
    connect: async () => {
      trainer.connects += 1;
      device.gatt.connected = true;
      return { getPrimaryService: async () => ({ getCharacteristic: async (name) => ({ indoor_bike_data: bike, fitness_machine_feature: feature, fitness_machine_control_point: control })[name] }) };
    },
    disconnect: () => {
      if (!device.gatt.connected) return;
      device.gatt.connected = false;
      device.dispatchEvent(new Event('gattserverdisconnected'));
    },
  };
  trainer.device = device;
  return trainer;
}

async function connect(features) {
  const trainer = createTrainer(features);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { bluetooth: { requestDevice: async () => trainer.device } } });
  const manager = new DeviceManager();
  await manager.connect('trainer');
  return { trainer, manager };
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  mock.method(console, 'warn', () => {});
});

test('a pause wins over a harder target that is still being sent', async () => {
  const { trainer, manager } = await connect(ERG);
  manager.send({ type: 'ease' });
  await pass(300);
  manager.send({ type: 'erg', watts: 350 });
  manager.send({ type: 'ease' });
  await pass(300);
  assert.deepEqual(trainer.targets, ['50 W', '350 W', '50 W']);
});

test('a refused or unanswered release is repeated until the trainer confirms it', async () => {
  for (const reply of [4, 0]) {
    const { trainer, manager } = await connect(ERG);
    manager.send({ type: 'erg', watts: 300 });
    await pass(300);
    trainer.reply = reply;
    manager.send({ type: 'ease' });
    await pass(3500);
    assert.match(manager.getSnapshot().trainer.controlError, /versucht es weiter/);
    trainer.reply = 1;
    await pass(5000);
    assert.equal(trainer.targets.at(-1), '50 W');
    assert.equal(manager.getSnapshot().trainer.controlError, undefined);
    const { length } = trainer.targets;
    await pass(5000);
    assert.equal(trainer.targets.length, length, 'a confirmed target is not sent again');
  }
});

test('a trainer without power control gets a flat road as easy load', async () => {
  const { trainer, manager } = await connect(SIM);
  manager.send({ type: 'sim', grade: 0.08 });
  await pass(300);
  manager.send({ type: 'ease' });
  await pass(300);
  assert.deepEqual(trainer.targets, ['8 %', '0 %']);
});

test('a stuck write leads to a new connection that delivers the newest target', async () => {
  const { trainer, manager } = await connect(ERG);
  manager.send({ type: 'erg', watts: 300 });
  await pass(300);
  trainer.hangs = true;
  manager.send({ type: 'erg', watts: 310 });
  await pass(100);
  manager.send({ type: 'ease' });
  await pass(3000);
  assert.equal(manager.getSnapshot().trainer.status, 'reconnecting');
  trainer.hangs = false;
  await pass(1500);
  assert.equal(manager.getSnapshot().trainer.status, 'connected');
  assert.equal(trainer.connects, 2);
  assert.equal(trainer.targets.at(-1), '50 W');
});

test('each reading expires on its own and the display follows', async () => {
  const { trainer, manager } = await connect(ERG);
  trainer.bike.emit(0x41, 0, 44, 1);
  assert.equal(manager.getSnapshot().metrics.power, 300);
  await pass(4000);
  trainer.bike.emit(0x05, 0, 180, 0);
  await pass(2000);
  trainer.bike.emit(0x05, 0, 180, 0);
  assert.deepEqual([manager.readMetrics().power, manager.readMetrics().cadence], [0, 90]);
  await pass(6000);
  assert.deepEqual([manager.getSnapshot().metrics.power, manager.getSnapshot().metrics.cadence], [0, 0]);
});

test('an abandoned connection attempt does not touch the current one', async () => {
  const old = createTrainer(ERG);
  let finishOld;
  const { connect: connectOld } = old.device.gatt;
  old.device.gatt.connect = async () => { await new Promise((resolve) => { finishOld = resolve; }); return connectOld(); };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { bluetooth: { requestDevice: async () => old.device } } });
  const manager = new DeviceManager();
  const attempt = manager.connect('trainer');
  await settle();
  const current = createTrainer(SIM);
  navigator.bluetooth.requestDevice = async () => current.device;
  await manager.connect('trainer');
  finishOld();
  await attempt;
  old.bike.emit(0x41, 0, 44, 1);
  assert.equal(manager.readMetrics().power, 0);
  assert.equal(old.device.gatt.connected, false);
  assert.equal(manager.getSnapshot().trainer.simulation, true);
  assert.equal(manager.getSnapshot().trainer.erg, false);
});
