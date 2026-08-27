import type { TrainerMetrics } from '@/domain/trainer';

type BluetoothCharacteristic = {
  value?: DataView;
  startNotifications: () => Promise<BluetoothCharacteristic>;
  addEventListener: (type: 'characteristicvaluechanged', listener: (event: Event) => void) => void;
  removeEventListener: (type: 'characteristicvaluechanged', listener: (event: Event) => void) => void;
  writeValue: (value: BufferSource) => Promise<void>;
};

type BluetoothService = {
  getCharacteristic: (characteristic: string) => Promise<BluetoothCharacteristic>;
};

type BluetoothServer = {
  connected: boolean;
  getPrimaryService: (service: string) => Promise<BluetoothService>;
};

type BluetoothDevice = {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BluetoothServer>;
    disconnect: () => void;
  };
  addEventListener: (type: 'gattserverdisconnected', listener: () => void) => void;
};

type BluetoothApi = {
  requestDevice: (options: { filters: Array<{ services: string[] }>; optionalServices?: string[] }) => Promise<BluetoothDevice>;
};

type ConnectionState = {
  trainerConnected: boolean;
  heartRateConnected: boolean;
  trainerControlSupported: boolean;
};

type MetricsListener = (metrics: TrainerMetrics) => void;
type ConnectionListener = (state: ConnectionState) => void;

const FTMS_SERVICE = 'fitness_machine';
const INDOOR_BIKE_DATA = 'indoor_bike_data';
const FTMS_CONTROL_POINT = 'fitness_machine_control_point';
const HEART_RATE_SERVICE = 'heart_rate';
const HEART_RATE_MEASUREMENT = 'heart_rate_measurement';

function getBluetooth(): BluetoothApi | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { bluetooth?: BluetoothApi }).bluetooth;
}

function getEventValue(event: Event, characteristic: BluetoothCharacteristic) {
  return ((event as Event & { target?: BluetoothCharacteristic }).target?.value ?? characteristic.value);
}

function parseIndoorBikeData(value: DataView): Partial<TrainerMetrics> {
  const flags = value.getUint16(0, true);
  let offset = 2;
  const metrics: Partial<TrainerMetrics> = {};

  if ((flags & 0x01) === 0) {
    metrics.speed = value.getUint16(offset, true) / 100;
    offset += 2;
  }
  if (flags & 0x02) offset += 2;
  if (flags & 0x04) {
    metrics.cadence = value.getUint16(offset, true) / 2;
    offset += 2;
  }
  if (flags & 0x08) offset += 2;
  if (flags & 0x10) offset += 3;
  if (flags & 0x20) offset += 2;
  if (flags & 0x40) {
    metrics.power = value.getInt16(offset, true);
    offset += 2;
  }
  if (flags & 0x80) offset += 2;
  if (flags & 0x100) offset += 5;
  if (flags & 0x200 && offset < value.byteLength) metrics.heartRate = value.getUint8(offset);

  return metrics;
}

function parseHeartRate(value: DataView) {
  if (value.byteLength < 2) return undefined;
  return (value.getUint8(0) & 0x01) === 0 ? value.getUint8(1) : value.getUint16(1, true);
}

export class WebBluetoothManager {
  private trainerDevice?: BluetoothDevice;
  private heartRateDevice?: BluetoothDevice;
  private bikeDataCharacteristic?: BluetoothCharacteristic;
  private controlPointCharacteristic?: BluetoothCharacteristic;
  private heartRateCharacteristic?: BluetoothCharacteristic;
  private controlGranted = false;
  private metrics: TrainerMetrics = { power: 0, cadence: 0, speed: 0 };
  private metricsListener?: MetricsListener;
  private connectionListeners = new Set<ConnectionListener>();
  private trainerDataListener?: (event: Event) => void;
  private heartRateDataListener?: (event: Event) => void;

  isAvailable() {
    return Boolean(getBluetooth());
  }

  getConnectionState(): ConnectionState {
    return {
      trainerConnected: Boolean(this.trainerDevice?.gatt?.connected),
      heartRateConnected: Boolean(this.heartRateDevice?.gatt?.connected),
      trainerControlSupported: Boolean(this.controlPointCharacteristic),
    };
  }

  onMetrics(listener: MetricsListener) {
    this.metricsListener = listener;
    listener(this.metrics);
    return () => {
      if (this.metricsListener === listener) this.metricsListener = undefined;
    };
  }

  onConnection(listener: ConnectionListener) {
    this.connectionListeners.add(listener);
    listener(this.getConnectionState());
    return () => this.connectionListeners.delete(listener);
  }

  async connectTrainer() {
    const bluetooth = getBluetooth();
    if (!bluetooth) throw new Error('Web Bluetooth ist in diesem Browser nicht verfügbar. Nutze Chrome oder Edge über HTTPS oder localhost.');

    const device = this.trainerDevice?.gatt?.connected
      ? this.trainerDevice
      : await bluetooth.requestDevice({ filters: [{ services: [FTMS_SERVICE] }], optionalServices: [FTMS_SERVICE] });
    this.trainerDevice = device;
    device.addEventListener('gattserverdisconnected', () => {
      this.controlGranted = false;
      this.emitConnection();
    });

    const server = device.gatt ? await device.gatt.connect() : undefined;
    if (!server) throw new Error('Der Trainer bietet keine GATT-Verbindung an.');
    const service = await server.getPrimaryService(FTMS_SERVICE);
    this.bikeDataCharacteristic = await service.getCharacteristic(INDOOR_BIKE_DATA);
    this.trainerDataListener = (event) => {
      const value = getEventValue(event, this.bikeDataCharacteristic!);
      if (!value) return;
      this.metrics = { ...this.metrics, ...parseIndoorBikeData(value) };
      this.metricsListener?.(this.metrics);
    };
    await this.bikeDataCharacteristic.startNotifications();
    this.bikeDataCharacteristic.addEventListener('characteristicvaluechanged', this.trainerDataListener);

    try {
      this.controlPointCharacteristic = await service.getCharacteristic(FTMS_CONTROL_POINT);
    } catch {
      this.controlPointCharacteristic = undefined;
    }
    this.emitConnection();
  }

  async connectHeartRate() {
    const bluetooth = getBluetooth();
    if (!bluetooth) throw new Error('Web Bluetooth ist in diesem Browser nicht verfügbar.');

    const device = this.heartRateDevice?.gatt?.connected
      ? this.heartRateDevice
      : await bluetooth.requestDevice({ filters: [{ services: [HEART_RATE_SERVICE] }], optionalServices: [HEART_RATE_SERVICE] });
    this.heartRateDevice = device;
    device.addEventListener('gattserverdisconnected', () => this.emitConnection());

    const server = device.gatt ? await device.gatt.connect() : undefined;
    if (!server) throw new Error('Der Herzfrequenzsensor bietet keine GATT-Verbindung an.');
    const service = await server.getPrimaryService(HEART_RATE_SERVICE);
    this.heartRateCharacteristic = await service.getCharacteristic(HEART_RATE_MEASUREMENT);
    this.heartRateDataListener = (event) => {
      const value = getEventValue(event, this.heartRateCharacteristic!);
      const heartRate = value ? parseHeartRate(value) : undefined;
      if (heartRate === undefined) return;
      this.metrics = { ...this.metrics, heartRate };
      this.metricsListener?.(this.metrics);
    };
    await this.heartRateCharacteristic.startNotifications();
    this.heartRateCharacteristic.addEventListener('characteristicvaluechanged', this.heartRateDataListener);
    this.emitConnection();
  }

  async disconnectTrainer() {
    this.trainerDevice?.gatt?.disconnect();
    this.controlGranted = false;
    this.emitConnection();
  }

  async disconnectHeartRate() {
    this.heartRateDevice?.gatt?.disconnect();
    this.emitConnection();
  }

  async setTargetPower(watts: number) {
    if (!this.controlPointCharacteristic) throw new Error('Der Trainer unterstützt keine Zielwatt-Steuerung.');
    if (!this.trainerDevice?.gatt?.connected) throw new Error('Der Trainer ist nicht verbunden.');
    if (!this.controlGranted) {
      await this.controlPointCharacteristic.writeValue(new Uint8Array([0x00]));
      this.controlGranted = true;
    }
    const command = new ArrayBuffer(3);
    const view = new DataView(command);
    view.setUint8(0, 0x05);
    view.setInt16(1, Math.max(-32768, Math.min(32767, Math.round(watts))), true);
    await this.controlPointCharacteristic.writeValue(command);
  }

  dispose() {
    if (this.trainerDataListener && this.bikeDataCharacteristic) this.bikeDataCharacteristic.removeEventListener('characteristicvaluechanged', this.trainerDataListener);
    if (this.heartRateDataListener && this.heartRateCharacteristic) this.heartRateCharacteristic.removeEventListener('characteristicvaluechanged', this.heartRateDataListener);
    this.trainerDevice?.gatt?.disconnect();
    this.heartRateDevice?.gatt?.disconnect();
    this.connectionListeners.clear();
  }

  private emitConnection() {
    const state = this.getConnectionState();
    this.connectionListeners.forEach((listener) => listener(state));
  }
}
