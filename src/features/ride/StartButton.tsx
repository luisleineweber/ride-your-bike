import { Text, View } from 'react-native';

import type { RidePlan } from '@/domain/ride-engine';
import { useApp, useConnect, useDevices } from '@/state/app-context';
import type { DeviceKind } from '@/trainers/device-manager';
import { Button } from '@/ui/kit';
import { layout } from '@/ui/layout';

type Props = { plan: RidePlan; label: string; manualWatts?: number; variant?: 'primary' | 'secondary' };

/** Starts a ride. While a required device is missing, the same button connects it. */
export function StartButton({ plan, label, manualWatts, variant = 'primary' }: Props) {
  const { startRide } = useApp();
  const { available, trainer, heartRate, metrics } = useDevices();
  const connect = useConnect();

  if (!available) return <Hint text="Dieser Browser unterstützt kein Bluetooth. Öffne die App am PC oder auf Android in Chrome oder Edge."><Button label={label} icon="play" variant={variant} disabled onPress={() => undefined} /></Hint>;

  const missing: { kind: DeviceKind; name: string; status: string } | null = trainer.status !== 'connected'
    ? { kind: 'trainer', name: 'Trainer', status: trainer.status }
    : plan.kind === 'heartRate' && metrics.heartRate === undefined
      ? { kind: 'heartRate', name: 'Pulsgurt', status: heartRate.status }
      : null;
  if (missing) {
    const isBusy = missing.status === 'connecting' || missing.status === 'reconnecting';
    // A connected strap without a reading is not worn correctly. Connecting again would not help.
    const waitsForPulse = missing.status === 'connected';
    return <Hint text={waitsForPulse ? 'Der Gurt ist verbunden, misst aber keinen Puls.' : undefined}>
      <Button label={waitsForPulse ? 'Warte auf Puls …' : isBusy ? `${missing.name} wird verbunden …` : `${missing.name} verbinden`} icon={missing.kind === 'trainer' ? 'trainer' : 'heart'} variant={variant} disabled={isBusy || waitsForPulse} onPress={() => void connect(missing.kind)} />
    </Hint>;
  }

  const needsErg = plan.kind === 'workout' || plan.kind === 'heartRate' || plan.kind === 'free';
  if (plan.kind === 'heartRate' && !trainer.erg) return <Hint text="Dein Trainer lässt sich nicht auf Watt regeln. Ohne diese Funktion kann die App deinen Puls nicht steuern."><Button label={label} icon="play" variant={variant} disabled onPress={() => undefined} /></Hint>;
  const hint = needsErg && !trainer.erg
    ? 'Dein Trainer lässt sich nicht steuern. Du siehst das Ziel und hältst es selbst.'
    : plan.kind === 'route' && !trainer.simulation ? 'Dein Trainer simuliert keine Steigung. Der Widerstand bleibt gleich.' : undefined;
  return <Hint text={hint}><Button label={label} icon="play" variant={variant} onPress={() => startRide(plan, manualWatts)} /></Hint>;
}

function Hint({ text, children }: { text?: string; children: React.ReactNode }) {
  return <View style={{ gap: 8 }}>
    {text ? <Text style={layout.muted}>{text}</Text> : null}
    {children}
  </View>;
}
