import { encodeSimulation, encodeTargetPower, parseControlResponse, requestControl, startTraining } from '@/trainers/ftms';
import { notify, type BluetoothCharacteristic } from '@/trainers/bluetooth-sensor';

export type TrainerTarget = { type: 'erg'; watts: number } | { type: 'sim'; grade: number };

type Callbacks = {
  isCurrent: () => boolean;
  onError: (error: string | undefined) => void;
  /** The write itself never finished. Only a new connection frees the Bluetooth queue. */
  onStalled: () => void;
};

const RESPONSE_TIMEOUT = 3000;
const RETRY_DELAY = 1000;

const isSame = (a: TrainerTarget | undefined, b: TrainerTarget) => a?.type === b.type
  && (a.type === 'erg' ? a.watts === (b as { watts: number }).watts : a.grade === (b as { grade: number }).grade);

/**
 * Brings the trainer to the newest target, one Bluetooth write at a time. A failed write is
 * repeated until the trainer confirms it, because a paused or finished ride sends nothing again.
 */
export class TrainerControl {
  private hasControl = false;
  private isSending = false;
  private wanted?: TrainerTarget;
  private confirmed?: TrainerTarget;
  private pending?: { request: number; settle: (success: boolean) => void };
  private readonly controlPoint: BluetoothCharacteristic;
  private readonly callbacks: Callbacks;

  private constructor(controlPoint: BluetoothCharacteristic, callbacks: Callbacks) {
    this.controlPoint = controlPoint;
    this.callbacks = callbacks;
  }

  static async create(controlPoint: BluetoothCharacteristic, callbacks: Callbacks) {
    const control = new TrainerControl(controlPoint, callbacks);
    // Trainers may refuse commands until the client listens for their responses.
    await notify(controlPoint, callbacks.isCurrent, (value) => {
      const response = parseControlResponse(value);
      if (response && response.request === control.pending?.request) control.pending.settle(response.success);
    });
    return control;
  }

  send(target: TrainerTarget) {
    this.wanted = target;
    if (!this.isSending) void this.synchronize();
  }

  private async synchronize() {
    this.isSending = true;
    while (this.callbacks.isCurrent() && this.wanted && !isSame(this.confirmed, this.wanted)) {
      const target = this.wanted;
      try {
        if (!this.hasControl) {
          await this.request(requestControl());
          await this.request(startTraining());
          this.hasControl = true;
        }
        await this.request(target.type === 'erg' ? encodeTargetPower(target.watts) : encodeSimulation(target.grade));
        this.confirmed = target;
        if (this.callbacks.isCurrent()) this.callbacks.onError(undefined);
      } catch (error) {
        if (!this.callbacks.isCurrent()) break;
        this.confirmed = undefined;
        this.hasControl = false;
        console.warn('Trainer-Befehl fehlgeschlagen', error);
        this.callbacks.onError('Der Trainer nimmt das Ziel gerade nicht an. Die App versucht es weiter. Bleibt der Widerstand zu hoch, hör auf zu treten.');
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
      }
    }
    this.isSending = false;
  }

  private async request(command: Uint8Array<ArrayBuffer>) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isWritten = false;
    const response = new Promise<boolean>((resolve) => { this.pending = { request: command[0], settle: resolve }; });
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        if (!isWritten) this.callbacks.onStalled();
        reject(new Error(`Befehl 0x${command[0].toString(16)} wurde nicht bestätigt.`));
      }, RESPONSE_TIMEOUT);
    });
    const write = async () => {
      await this.controlPoint.writeValueWithResponse(command);
      isWritten = true;
      if (!await response) throw new Error(`Befehl 0x${command[0].toString(16)} wurde abgelehnt.`);
    };
    try {
      await Promise.race([write(), timeout]);
    } finally {
      clearTimeout(timer);
      this.pending = undefined;
    }
  }
}
