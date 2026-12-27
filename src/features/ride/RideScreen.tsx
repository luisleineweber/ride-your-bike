import { useCallback, useEffect } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { MIN_RIDE_SECONDS, toRide } from '@/domain/history';
import { average } from '@/domain/power-metrics';
import { changeFreeWatts, changeIntensity, currentGrade, currentStep, describeStep, planSeconds, rideSeconds, routeMeters, skipStep, targetWatts, type RideState } from '@/domain/ride-engine';
import { formatStepDuration, stepAverage } from '@/domain/workout';
import { getPowerZone } from '@/domain/zones';
import { DeviceStatusButton } from '@/features/devices/DevicesSheet';
import { useApp, useConnect, useDevices } from '@/state/app-context';
import { saveRideAsTcx } from '@/state/files';
import type { useRide } from '@/state/use-ride';
import { useWakeLock } from '@/state/use-wake-lock';
import { colors, zoneColors } from '@/theme/colors';
import { ElevationChart, HeartRateProfile, LineChart, ProgressOverlay, WorkoutProfile } from '@/ui/charts';
import { useDialog } from '@/ui/Dialog';
import { formatClock, formatDistance, formatGrade, formatSpeed } from '@/ui/format';
import { Button, IconButton, Notice, Stat, Stepper } from '@/ui/kit';
import { layout, useIsWide } from '@/ui/layout';

type Session = ReturnType<typeof useRide>;
type Props = { ride: RideState; session: Session; isSaveFailed: boolean; onSave: () => void; onDiscard: () => void };

/** One second of power jumps around. Three seconds stay readable and still react quickly. */
const recentPower = (ride: RideState, live: number) => ride.status === 'running' && ride.samples.power.length ? Math.round(average(ride.samples.power.slice(-3))) : live;

export function RideScreen({ ride, session, isSaveFailed, onSave, onDiscard }: Props) {
  const { data } = useApp();
  const { metrics, trainer } = useDevices();
  const showDialog = useDialog();
  const isWide = useIsWide();
  const { pause, resume, change } = session;
  const isRunning = ride.status === 'running';
  const canToggle = isRunning || trainer.status === 'connected';
  useWakeLock(data.settings.keepScreenAwake && isRunning);

  const askToEnd = useCallback(() => {
    pause();
    const isLongEnough = rideSeconds(ride) >= MIN_RIDE_SECONDS;
    showDialog({
      title: 'Fahrt beenden?',
      message: isLongEnough ? `Du bist ${formatClock(rideSeconds(ride))} gefahren.` : 'Fahrten unter einer Minute werden nicht gespeichert.',
      actions: [
        ...(isLongEnough ? [{ label: 'Beenden und speichern', onPress: onSave }] : []),
        { label: 'Weiterfahren', variant: 'secondary' as const, onPress: resume },
        { label: 'Fahrt verwerfen', variant: 'danger' as const, onPress: onDiscard },
      ],
    });
  }, [onDiscard, onSave, pause, resume, ride, showDialog]);

  const adjust = useCallback((direction: 1 | -1) => change((current) => current.plan.kind === 'free' ? changeFreeWatts(current, direction * 5) : current.plan.kind === 'workout' ? changeIntensity(current, direction * 0.05) : current), [change]);
  useRideKeys({ isEnabled: !isSaveFailed, toggle: isRunning ? pause : canToggle ? resume : () => undefined, skip: () => change(skipStep), adjust });

  const step = currentStep(ride);
  const cell = isWide ? undefined : screen.stat;
  return <View style={layout.fill}>
    <ScrollView style={layout.fill} contentContainerStyle={[layout.page, screen.page]}>
      <View style={layout.row}>
        <View style={layout.grow}>
          <Text accessibilityRole="header" aria-level={1} numberOfLines={1} style={layout.title}>{ride.plan.title}</Text>
          <Text style={[layout.number, { color: colors.muted }]}>{formatClock(rideSeconds(ride))}{planSeconds(ride.plan) ? ` · noch ${formatClock(planSeconds(ride.plan)! - ride.position)}` : ''}</Text>
        </View>
        <DeviceStatusButton />
      </View>
      {isSaveFailed
        ? <Notice tone="error">Die Fahrt ließ sich nicht speichern, wahrscheinlich ist der Browser-Speicher voll. Sichere sie als Datei oder versuche es erneut.</Notice>
        : <RideNotices ride={ride} />}
      {session.isBackupFailing && !isSaveFailed ? <Notice tone="warning">Die Zwischensicherung schlägt fehl. Schließt sich der Browser, geht diese Fahrt verloren.</Notice> : null}
      <Target ride={ride} power={recentPower(ride, metrics.power)} heartRate={metrics.heartRate} isWide={isWide} />
      <PlanChart ride={ride} height={isWide ? 170 : 90} />
      <View style={[layout.stats, screen.stats]}>
        {ride.plan.kind === 'heartRate'
          ? <Stat label="Leistung" value={String(recentPower(ride, metrics.power))} unit="W" size="large" style={cell} />
          : <Stat label="Puls" value={metrics.heartRate ? String(metrics.heartRate) : '–'} unit="bpm" color={colors.red} size="large" style={cell} />}
        <Stat label="Trittfrequenz" value={String(Math.round(metrics.cadence))} unit="rpm" color={colors.blue} size="large" style={cell} />
        <SpeedStats ride={ride} style={cell} />
      </View>
    </ScrollView>
    {isSaveFailed ? <View style={layout.dock}>
      <Button label="Erneut speichern" onPress={onSave} />
      <Button label="Als TCX sichern" icon="download" variant="secondary" onPress={() => void saveRideAsTcx(toRide(ride))} />
      <Button label="Fahrt verwerfen" variant="danger" onPress={onDiscard} />
    </View> : <View style={layout.dock}>
      {ride.plan.kind === 'workout' ? <Stepper label="Intensität" value={String(Math.round(ride.intensity * 100))} unit="% Intensität" onStep={adjust} /> : null}
      {ride.plan.kind === 'free' ? <Stepper label="Zielleistung" value={String(Math.round(ride.manualWatts))} unit="W Ziel" onStep={adjust} /> : null}
      <View style={layout.row}>
        <Button label="Beenden" variant="danger" onPress={askToEnd} style={screen.side} />
        <Button label={isRunning ? 'Pause' : 'Weiter'} icon={isRunning ? 'pause' : 'play'} disabled={!canToggle} onPress={isRunning ? pause : resume} style={[layout.grow, screen.side]} />
        {step && isWide ? <Button label="Überspringen" icon="skip" variant="secondary" onPress={() => change(skipStep)} /> : null}
        {step && !isWide ? <IconButton icon="skip" label="Überspringen" onPress={() => change(skipStep)} style={screen.skip} /> : null}
      </View>
    </View>}
  </View>;
}

function useRideKeys({ isEnabled, toggle, skip, adjust }: { isEnabled: boolean; toggle: () => void; skip: () => void; adjust: (direction: 1 | -1) => void }) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !isEnabled) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      // An open dialog and focused buttons handle their own keys.
      if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('[role="dialog"], [aria-modal="true"], input')) return;
      if (event.key === ' ' && !target?.closest('button, [role="button"]')) toggle();
      else if (event.key === 'ArrowRight') skip();
      else if (event.key === 'ArrowUp') adjust(1);
      else if (event.key === 'ArrowDown') adjust(-1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjust, isEnabled, skip, toggle]);
}

function RideNotices({ ride }: { ride: RideState }) {
  const { trainer, metrics } = useDevices();
  const connect = useConnect();
  if (trainer.status !== 'connected') {
    const isBusy = trainer.status !== 'disconnected';
    return <Notice tone="warning" action={isBusy ? undefined : <Button label="Trainer verbinden" variant="secondary" onPress={() => void connect('trainer')} />}>
      {ride.pauseReason === 'recovered' ? 'Deine unterbrochene Fahrt ist noch da. Verbinde den Trainer und fahr weiter, oder beende und speichere sie.'
        : !isBusy ? 'Der Trainer ist getrennt. Die Fahrt ist pausiert.'
          : `Die Verbindung zum Trainer ist unterbrochen. Die App verbindet ihn neu${ride.pauseReason === 'disconnected' ? ' und fährt dann automatisch weiter' : ''}.`}
    </Notice>;
  }
  if (trainer.controlError) return <Notice tone="error">{trainer.controlError}</Notice>;
  if (ride.plan.kind === 'heartRate' && metrics.heartRate === undefined) return <Notice tone="warning">Kein Puls. Die App hält die Leistung niedrig, bis der Gurt wieder misst.</Notice>;
  return null;
}

/** The value to steer by, its target and the time left. Readable from the saddle. */
function Target({ ride, power, heartRate, isWide }: { ride: RideState; power: number; heartRate?: number; isWide: boolean }) {
  const { plan, rider } = ride;
  const isNarrow = useWindowDimensions().width < 380;
  const step = currentStep(ride);
  const watts = targetWatts(ride);
  const isHeartRate = plan.kind === 'heartRate';
  const band = isHeartRate && step ? plan.steps[step.index] : null;
  const value = isHeartRate ? (heartRate ? String(heartRate) : '–') : String(power);
  const target = band ? `${Math.round(band.low * rider.maxHeartRate)}–${Math.round(band.high * rider.maxHeartRate)} bpm`
    : watts !== null ? `${watts} W` : formatGrade(currentGrade(ride));
  const zone = getPowerZone((watts ?? power) / rider.ftp);
  return <View style={screen.target}>
    <View style={layout.grow}>
      <Text style={layout.muted}>{isHeartRate ? 'Puls in bpm' : 'Leistung in Watt'}</Text>
      <Text accessibilityLabel={`${value} ${isHeartRate ? 'Schläge pro Minute' : 'Watt'}`} numberOfLines={1} style={[screen.value, isNarrow && screen.valueNarrow, isWide && screen.valueWide]}>{value}</Text>
    </View>
    <View style={screen.targetSide}>
      <View>
        <Text style={layout.muted}>{plan.kind === 'route' ? 'Steigung' : 'Ziel'}</Text>
        <View style={[screen.targetPill, plan.kind === 'route' && { backgroundColor: colors.sunken }]}><Text style={screen.targetValue}>{target}</Text></View>
      </View>
      {step ? <View>
        <Text numberOfLines={1} style={layout.muted}>{step.name}</Text>
        <Text accessibilityLabel={`Noch ${formatClock(step.remaining)}`} style={screen.remaining}>{formatClock(step.remaining)}</Text>
      </View> : <View style={layout.row}>
        <View style={[screen.zoneDot, { backgroundColor: zoneColors[zone.id - 1] }]} /><Text style={layout.muted}>{zone.name}</Text>
      </View>}
    </View>
  </View>;
}

function PlanChart({ ride, height }: { ride: RideState; height: number }) {
  const { plan, rider } = ride;
  if (plan.kind === 'route') return <ProgressOverlay progress={ride.meters / routeMeters(plan)!}><ElevationChart profile={plan.profile} height={height + 20} label="Höhenprofil der Route" /></ProgressOverlay>;
  if (plan.kind === 'free') {
    const recent = ride.samples.power.slice(-300);
    return recent.length > 10 ? <LineChart values={recent} seconds={recent.length} color={colors.ink} unit="W" label="Leistung der letzten fünf Minuten" height={height + 20} /> : null;
  }
  const step = currentStep(ride);
  const progress = ride.position / (planSeconds(plan) ?? 1);
  if (plan.kind === 'heartRate') {
    const next = step ? plan.steps[step.index + 1] : undefined;
    return <View style={{ gap: 10 }}>
      <ProgressOverlay progress={progress}><HeartRateProfile steps={plan.steps} height={height} label="Pulsprofil des Programms" /></ProgressOverlay>
      <Text style={layout.muted}>{next ? `Danach ${next.name}, ${formatStepDuration(next.seconds)}, ${Math.round(next.low * rider.maxHeartRate)}–${Math.round(next.high * rider.maxHeartRate)} bpm` : 'Letzter Abschnitt'}</Text>
    </View>;
  }
  const next = step ? plan.steps[step.index + 1] : undefined;
  return <View style={{ gap: 10 }}>
    <ProgressOverlay progress={progress}><WorkoutProfile steps={plan.steps} height={height} label="Leistungsprofil des Workouts" /></ProgressOverlay>
    <Text style={layout.muted}>{next ? `Danach ${describeStep(next)}, ${formatStepDuration(next.seconds)}, ${Math.round(stepAverage(next) * rider.ftp * ride.intensity)} W` : 'Letzter Abschnitt'}</Text>
  </View>;
}

function SpeedStats({ ride, style }: { ride: RideState; style?: StyleProp<ViewStyle> }) {
  const { distanceUnit } = useApp().data.settings;
  const speed = formatSpeed(ride.status === 'running' ? ride.speed * 3.6 : 0, distanceUnit);
  const end = routeMeters(ride.plan);
  const distance = formatDistance((end === null ? ride.meters : end - ride.meters) / 1000, distanceUnit);
  return <>
    <Stat label="Tempo" value={speed.value} unit={speed.unit} color={colors.green} size="large" style={style} />
    <Stat label={end === null ? 'Strecke' : 'Noch'} value={distance.value} unit={distance.unit} size="large" style={style} />
  </>;
}

const screen = StyleSheet.create({
  page: { gap: 20, paddingBottom: 20 },
  stats: { justifyContent: 'space-between' },
  target: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 24, backgroundColor: colors.card },
  value: { color: colors.ink, fontSize: 76, lineHeight: 84, fontWeight: '800', letterSpacing: -3, fontVariant: ['tabular-nums'] },
  valueNarrow: { fontSize: 56, lineHeight: 64, letterSpacing: -2 },
  valueWide: { fontSize: 128, lineHeight: 136, letterSpacing: -6 },
  targetSide: { gap: 12, minWidth: 116 },
  targetPill: { alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.accent },
  targetValue: { color: colors.ink, fontSize: 22, lineHeight: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  remaining: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  zoneDot: { width: 12, height: 12, borderRadius: 4 },
  side: { paddingHorizontal: 16 },
  skip: { width: 56, height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  stat: { width: '45%' },
});
