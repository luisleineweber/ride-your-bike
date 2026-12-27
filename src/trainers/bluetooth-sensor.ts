export type BluetoothCharacteristic = EventTarget & {
  value?: DataView;
  startNotifications: () => Promise<unknown>;
  readValue: () => Promise<DataView>;
  writeValueWithResponse: (value: BufferSource) => Promise<void>;
};

export type BluetoothService = { getCharacteristic: (name: string) => Promise<BluetoothCharacteristic> };

type BluetoothDevice = EventTarget & {
  name?: string;
  gatt?: { connected: boolean; connect: () => Promise<{ getPrimaryService: (name: string) => Promise<BluetoothService> }>; disconnect: () => void };
};

type BluetoothApi = { requestDevice: (options: { filters: Array<{ services: string[] }> }) => Promise<BluetoothDevice> };

export type SensorStatus = 'disconnected' | 'connecting' | 'reconnecting' | 'connected';

const RECONNECT_DELAYS = [500, 1000, 2000, 4000, 8000, 15000, 15000, 30000];

const getBluetooth = () => typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { bluetooth?: BluetoothApi }).bluetooth;

export const isBluetoothAvailable = () => getBluetooth() !== undefined;

/** Listens until the connection that asked for it is replaced or lost. */
export async function notify(characteristic: BluetoothCharacteristic, isCurrent: () => boolean, listener: (value: DataView) => void) {
  const onChange = () => {
    if (!isCurrent()) characteristic.removeEventListener('characteristicvaluechanged', onChange);
    else if (characteristic.value) listener(characteristic.value);
  };
  characteristic.addEventListener('characteristicvaluechanged', onChange);
  await characteristic.startNotifications();
}

/** One Bluetooth device: selection, connection and automatic reconnection. */
export class BluetoothSensor {
  status: SensorStatus = 'disconnected';
  name?: string;
  private device?: BluetoothDevice;
  private retryTimer?: ReturnType<typeof setTimeout>;
  /** Changes with every manual connect or disconnect. Work from an older session stops. */
  private session = 0;
  /** Identifies one established connection. A reconnect gets a new one. */
  private connection?: symbol;
  private readonly service: string;
  private readonly setUp: (service: BluetoothService, isCurrent: () => boolean) => Promise<void>;
  private readonly onChange: () => void;

  constructor(service: string, setUp: (service: BluetoothService, isCurrent: () => boolean) => Promise<void>, onChange: () => void) {
    this.service = service;
    this.setUp = setUp;
    this.onChange = onChange;
  }

  /** Opens the browser's device picker. Must run in response to a tap or click. */
  async connect() {
    const bluetooth = getBluetooth();
    if (!bluetooth) throw new Error('Dieser Browser unterstützt kein Bluetooth. Öffne die App in Chrome oder Edge.');
    const device = await bluetooth.requestDevice({ filters: [{ services: [this.service] }] });
    this.disconnect();
    const session = this.session;
    this.device = device;
    this.name = device.name;
    device.addEventListener('gattserverdisconnected', () => {
      if (session === this.session) this.reconnect();
    });
    this.setStatus('connecting');
    try {
      await this.open(session);
    } catch (error) {
      if (session === this.session) this.disconnect();
      throw error;
    }
  }

  /** Replaces a lost or stuck connection. */
  reconnect() {
    if (this.status !== 'connected') return;
    this.connection = undefined;
    this.setStatus('reconnecting');
    this.device?.gatt?.disconnect();
    this.scheduleReconnect(this.session, 0);
  }

  disconnect() {
    this.session += 1;
    this.connection = undefined;
    clearTimeout(this.retryTimer);
    const { device } = this;
    this.device = undefined;
    this.setStatus('disconnected');
    device?.gatt?.disconnect();
  }

  private async open(session: number) {
    const { device } = this;
    const gatt = device?.gatt;
    if (!gatt) throw new Error('Das Gerät bietet keine Verbindung an.');
    const connection = Symbol('connection');
    this.connection = connection;
    const isCurrent = () => this.connection === connection;
    const server = await gatt.connect();
    if (session !== this.session) {
      // The rider gave up on this device while it was still connecting.
      if (this.device !== device) gatt.disconnect();
      return;
    }
    await this.setUp(await server.getPrimaryService(this.service), isCurrent);
    if (!isCurrent()) return;
    if (!gatt.connected) throw new Error('Die Verbindung wurde sofort wieder getrennt.');
    this.setStatus('connected');
  }

  private scheduleReconnect(session: number, attempt: number) {
    if (attempt >= RECONNECT_DELAYS.length) {
      this.disconnect();
      return;
    }
    this.retryTimer = setTimeout(() => {
      this.open(session).catch((error: unknown) => {
        if (session !== this.session) return;
        console.warn(`Wiederverbindung mit ${this.name ?? 'Gerät'} fehlgeschlagen (Versuch ${attempt + 1})`, error);
        this.scheduleReconnect(session, attempt + 1);
      });
    }, RECONNECT_DELAYS[attempt]);
  }

  private setStatus(status: SensorStatus) {
    this.status = status;
    this.onChange();
  }
}
