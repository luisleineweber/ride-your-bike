let context: AudioContext | undefined;

/** Must first run in response to a tap, otherwise browsers block audio. */
export function unlockSound() {
  if (typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  void context.resume();
}

export function beep(kind: 'countdown' | 'change') {
  if (!context || context.state !== 'running') return;
  const length = kind === 'change' ? 0.35 : 0.1;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = kind === 'change' ? 1175 : 784;
  gain.gain.setValueAtTime(0.18, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + length);
}
