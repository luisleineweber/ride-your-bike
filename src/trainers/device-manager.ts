import type { TrainerCommand } from '@/domain/ride-engine';
import type { TrainerMetrics } from '@/domain/trainer';
import { BluetoothSensor, isBluetoothAvailable, notify, type SensorStatus } from '@/trainers/bluetooth-sensor';
import { parseHeartRate, parseIndoorBikeData, parseTargetFeatures } from '@/trainers/ftms';
import { TrainerControl, type TrainerTarget } from '@/trainers/trainer-control';

export type DeviceKind = 'trainer' | 'heartRate';

export type DeviceSnapshot = {
  available: boolean;
  metrics: TrainerMetrics;
  trainer: { status: SensorStatus; name?: string; erg: boolean; simulation: boolean; controlError?: string };
  heartRate: { status: SensorStatus; name?: string };
};

/** Values older than this no longer describe the rider. */
const STALE_AFTER = 5000;
const EASY_WATTS = 50;

type Reading = { value: number; at: number };
const NO_READING: Reading = { value: 0, at: 0 };

/** Owns both sensors and publishes one immutable snapshot, usable with useSyncExternalStore. */
export class DeviceManager {
  private readonly listeners = new Set<() => void>();
  private features = { erg: false, simulation: false };
  private control?: TrainerControl;
  private controlError?: string;
  /** The newest wish of the ride. A trainer that reconnects gets it again. */
  private command?: TrainerCommand;
  private staleTimer?: ReturnType<typeof setTimeout>;
  // Trainers may split power and cadence over several packets, so each value has its own age.
  private power = NO_READING;
  private cadence = NO_READING;
  private strap = NO_READING;
  /** Heart rate that the trainer relays, used when no strap is connected directly. */
  private relayed = NO_READING;

  private readonly trainer: BluetoothSensor = new BluetoothSensor('fitness_machine', async (service, isCurrent) => {
    this.power = NO_READING;
    this.cadence = NO_READING;
    this.relayed = NO_READING;
    this.features = { erg: false, simulation: false };
    await notify(await service.getCharacteristic('indoor_bike_data'), isCurrent, (value) => {
      const { power, cadence, heartRate } = parseIndoorBikeData(value);
      const at = Date.now();
      if (power !== undefined) this.power = { value: power, at };
      if (cadence !== undefined) this.cadence = { value: cadence, at };
      if (heartRate !== undefined) this.relayed = { value: heartRate, at };
      this.publishReading();
    });
    try {
      const features = parseTargetFeatures(await (await service.getCharacteristic('fitness_machine_feature')).readValue());
      const control = await TrainerControl.create(await service.getCharacteristic('fitness_machine_control_point'), {
        isCurrent,
        onError: (error) => {
          if (this.controlError === error) return;
          this.controlError = error;
          this.publish();
        },
        onStalled: () => { if (isCurrent()) this.trainer.reconnect(); },
      });
      if (!isCurrent()) return;
      this.control = control;
      this.features = features;
    } catch (error) {
      // Power meters and simple trainers send data but cannot be controlled. The app then only shows targets.
      if (!(error instanceof Error) || error.name !== 'NotFoundError') throw error;
    }
  }, () => this.onTrainerChange());

  private readonly heartRate = new BluetoothSensor('heart_rate', async (service, isCurrent) => {
    this.strap = NO_READING;
    await notify(await service.getCharacteristic('heart_rate_measurement'), isCurrent, (value) => {
      const heartRate = parseHeartRate(value);
      this.strap = heartRate === undefined ? NO_READING : { value: heartRate, at: Date.now() };
      this.publishReading();
    });
  }, () => this.publish());

  private snapshot = this.createSnapshot();

  getSnapshot = () => this.snapshot;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  connect(kind: DeviceKind) {
    return this[kind].connect();
  }

  disconnect(kind: DeviceKind) {
    this[kind].disconnect();
  }

  /** Reads the values at this moment, without data from sensors that went silent. */
  readMetrics(): TrainerMetrics {
    const now = Date.now();
    const read = (sensor: BluetoothSensor, reading: Reading) => sensor.status === 'connected' && now - reading.at < STALE_AFTER ? reading.value : undefined;
    return {
      power: read(this.trainer, this.power) ?? 0,
      cadence: read(this.trainer, this.cadence) ?? 0,
      heartRate: read(this.heartRate, this.strap) ?? read(this.trainer, this.relayed),
    };
  }

  /** Brings the trainer to a target if it supports it. Repeated equal targets cost nothing. */
  send(command: TrainerCommand) {
    this.command = command;
    const target = this.toTarget(command);
    if (target && this.trainer.status === 'connected') this.control?.send(target);
  }

  private toTarget(command: TrainerCommand): TrainerTarget | undefined {
    const { erg, simulation } = this.features;
    if (command.type === 'ease') return erg ? { type: 'erg', watts: EASY_WATTS } : simulation ? { type: 'sim', grade: 0 } : undefined;
    return (command.type === 'erg' ? erg : simulation) ? command : undefined;
  }

  private onTrainerChange() {
    if (this.trainer.status !== 'connected') {
      this.control = undefined;
      this.controlError = undefined;
    }
    this.publish();
    // The listeners may have changed the command, so this comes last.
    if (this.trainer.status === 'connected' && this.command) this.send(this.command);
  }

  /** Publishes again when the last reading expires, because silent sensors cause no more events. */
  private publishReading() {
    clearTimeout(this.staleTimer);
    this.staleTimer = setTimeout(() => this.publish(), STALE_AFTER + 50);
    this.publish();
  }

  private createSnapshot(): DeviceSnapshot {
    return {
      available: isBluetoothAvailable(),
      metrics: this.readMetrics(),
      trainer: { status: this.trainer.status, name: this.trainer.name, ...this.features, controlError: this.controlError },
      heartRate: { status: this.heartRate.status, name: this.heartRate.name },
    };
  }

  private publish() {
    this.snapshot = this.createSnapshot();
    this.listeners.forEach((listener) => listener());
  }
}
