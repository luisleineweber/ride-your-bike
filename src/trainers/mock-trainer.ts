import type { TrainerAdapter, TrainerMetrics } from '@/domain/trainer';

type Listener = (metrics: TrainerMetrics) => void;

export class MockTrainer implements TrainerAdapter {
  private listener?: Listener;
  private interval?: ReturnType<typeof setInterval>;
  private connected = false;
  private targetPower = 150;
  private tick = 0;

  async connect() {
    this.connected = true;
    this.startTelemetry();
  }

  async disconnect() {
    this.connected = false;
    this.stopTelemetry();
  }

  async setTargetPower(watts: number) {
    this.targetPower = Math.max(0, watts);
  }

  async setResistance(_percent: number) {
    // The mock accepts resistance so workout logic can be tested before FTMS.
  }

  onMetrics(callback: Listener) {
    this.listener = callback;
    if (this.connected) {
      this.startTelemetry();
    }

    return () => {
      this.listener = undefined;
    };
  }

  private startTelemetry() {
    if (this.interval) {
      return;
    }

    this.interval = setInterval(() => {
      this.tick += 1;
      const wave = Math.sin(this.tick / 5) * 10;
      const power = Math.round(this.targetPower + wave);

      this.listener?.({
        power,
        cadence: Math.round(82 + Math.sin(this.tick / 7) * 4),
        speed: Math.round((power / 8.5) * 10) / 10,
        heartRate: Math.round(128 + Math.sin(this.tick / 9) * 5),
      });
    }, 1000);
  }

  private stopTelemetry() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }
}
