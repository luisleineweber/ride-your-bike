import type { TrainerMetrics } from '@/domain/trainer';

/** Reads fields in order and returns undefined once a short packet ends. */
function createReader(view: DataView, start: number) {
  let offset = start;
  const take = (size: number, read: (at: number) => number) => {
    if (offset + size > view.byteLength) {
      offset = view.byteLength;
      return undefined;
    }
    const value = read(offset);
    offset += size;
    return value;
  };
  return {
    uint8: () => take(1, (at) => view.getUint8(at)),
    uint16: () => take(2, (at) => view.getUint16(at, true)),
    int16: () => take(2, (at) => view.getInt16(at, true)),
    skip: (size: number) => { take(size, () => 0); },
  };
}

/** Indoor Bike Data (0x2AD2). Flywheel speed is ignored: the app calculates speed from power. */
export function parseIndoorBikeData(view: DataView): Partial<TrainerMetrics> {
  if (view.byteLength < 2) return {};
  const flags = view.getUint16(0, true);
  const reader = createReader(view, 2);
  const has = (bit: number) => (flags & (1 << bit)) !== 0;
  if (!has(0)) reader.skip(2);
  if (has(1)) reader.skip(2);
  const cadence = has(2) ? reader.uint16() : undefined;
  if (has(3)) reader.skip(2);
  if (has(4)) reader.skip(3);
  if (has(5)) reader.skip(2);
  const power = has(6) ? reader.int16() : undefined;
  if (has(7)) reader.skip(2);
  if (has(8)) reader.skip(5);
  const heartRate = has(9) ? reader.uint8() : undefined;
  return {
    ...(cadence === undefined ? {} : { cadence: cadence / 2 }),
    ...(power === undefined ? {} : { power }),
    ...(heartRate ? { heartRate } : {}),
  };
}

/** Heart Rate Measurement (0x2A37). A value of 0 means that the strap has no skin contact. */
export function parseHeartRate(view: DataView): number | undefined {
  if (view.byteLength < 2) return undefined;
  const wide = (view.getUint8(0) & 0x01) !== 0;
  if (wide && view.byteLength < 3) return undefined;
  return (wide ? view.getUint16(1, true) : view.getUint8(1)) || undefined;
}

/** Target Setting Features, second half of Fitness Machine Feature (0x2ACC). */
export function parseTargetFeatures(view: DataView) {
  const flags = view.byteLength >= 8 ? view.getUint32(4, true) : 0;
  return { erg: (flags & (1 << 3)) !== 0, simulation: (flags & (1 << 13)) !== 0 };
}

export const requestControl = () => new Uint8Array([0x00]);
export const startTraining = () => new Uint8Array([0x07]);

export function encodeTargetPower(watts: number) {
  const view = new DataView(new ArrayBuffer(3));
  view.setUint8(0, 0x05);
  view.setInt16(1, Math.round(Math.min(2000, Math.max(0, watts))), true);
  return new Uint8Array(view.buffer);
}

/** Simulation parameters: no wind, the given grade, rolling resistance 0.004 and wind resistance 0.51 kg/m. */
export function encodeSimulation(grade: number) {
  const view = new DataView(new ArrayBuffer(7));
  view.setUint8(0, 0x11);
  view.setInt16(1, 0, true);
  view.setInt16(3, Math.round(grade * 10000), true);
  view.setUint8(5, 40);
  view.setUint8(6, 51);
  return new Uint8Array(view.buffer);
}

/** Control point response: [0x80, request op code, result]. Result 1 is success. */
export function parseControlResponse(view: DataView) {
  if (view.byteLength < 3 || view.getUint8(0) !== 0x80) return undefined;
  return { request: view.getUint8(1), success: view.getUint8(2) === 1 };
}
