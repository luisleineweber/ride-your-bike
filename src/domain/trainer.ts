export type TrainerMetrics = {
  power: number;
  cadence: number;
  speed: number;
  heartRate?: number;
};

export interface TrainerAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  setTargetPower(watts: number): Promise<void>;
  setResistance(percent: number): Promise<void>;
  onMetrics(callback: (metrics: TrainerMetrics) => void): () => void;
}
