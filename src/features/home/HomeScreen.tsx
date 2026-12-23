import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { clampFreeWatts } from '@/domain/ride-engine';
import { getTrainingLoad, recommendWorkout, startOfWeek, sumRides } from '@/domain/training-load';
import { focusLabels } from '@/domain/workout';
import { getPowerZone } from '@/domain/zones';
import { DeviceStatusButton } from '@/features/devices/DevicesSheet';
import { StartButton } from '@/features/ride/StartButton';
import { toPlan } from '@/features/workouts/to-plan';
import { useApp, useDevices } from '@/state/app-context';
import { colors, zoneColors } from '@/theme/colors';
import { WorkoutProfile } from '@/ui/charts';
import { formatDistance, formatDuration } from '@/ui/format';
import { Button, Chip, Difficulty, Notice, SectionTitle, Stat, Stepper } from '@/ui/kit';
import { layout, useIsWide } from '@/ui/layout';

const timeOptions = [30, 45, 60, 90];

function greeting(hour: number) {
  if (hour < 5) return 'Gute Nacht';
  if (hour < 11) return 'Guten Morgen';
  return hour < 18 ? 'Guten Tag' : 'Guten Abend';
}

export function HomeScreen() {
  const { data, navigate } = useApp();
  const isWide = useIsWide();
  return <ScrollView style={layout.fill} contentContainerStyle={layout.page}>
    <View style={home.header}>
      <View style={layout.grow}>
        {isWide ? null : <Text style={layout.muted}>{greeting(new Date().getHours())}</Text>}
        <Text accessibilityRole="header" aria-level={1} style={isWide ? home.greeting : home.wordmark}>{isWide ? greeting(new Date().getHours()) : 'Ride Your Bike'}</Text>
      </View>
      <DeviceStatusButton />
    </View>
    {data.isSetUp ? null : <Notice action={<Button label="Werte eintragen" variant="secondary" onPress={() => navigate('settings')} />}>
      {`Die App rechnet mit ${data.settings.ftp} W FTP. Trag deine Werte ein, damit die Ziele zu dir passen.`}
    </Notice>}
    <LiveValues />
    <TodayCard />
    <View style={isWide ? home.columns : home.stack}>
      <View style={isWide && home.column}><FreeRideCard /></View>
      <View style={isWide && home.column}><WeekCard /></View>
    </View>
  </ScrollView>;
}

function LiveValues() {
  const { trainer, metrics } = useDevices();
  if (trainer.status !== 'connected') return null;
  return <View style={layout.stats}>
    <Stat label="Leistung" value={String(metrics.power)} unit="W" />
    <Stat label="Trittfrequenz" value={String(Math.round(metrics.cadence))} unit="rpm" color={colors.blue} />
    <Stat label="Puls" value={metrics.heartRate ? String(metrics.heartRate) : '–'} unit="bpm" color={colors.red} />
  </View>;
}

function TodayCard() {
  const { data, navigate } = useApp();
  const [minutes, setMinutes] = useState(45);
  const [variant, setVariant] = useState(0);
  const suggestion = useMemo(() => recommendWorkout(data.workouts, data.rides, minutes, variant), [data.workouts, data.rides, minutes, variant]);
  if (!suggestion) return null;
  const { workout, reason } = suggestion;
  return <View style={layout.card}>
    <View style={{ gap: 4 }}>
      <SectionTitle>Heute empfohlen</SectionTitle>
      <Text style={layout.muted}>{reason}</Text>
    </View>
    <View accessibilityRole="toolbar" accessibilityLabel="Verfügbare Zeit" style={layout.wrap}>
      {timeOptions.map((option) => <Chip key={option} label={`${option} min`} selected={option === minutes} onPress={() => { setMinutes(option); setVariant(0); }} />)}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={`${workout.title}, Details öffnen`} onPress={() => navigate('workout', workout.id)} style={({ pressed }) => [{ gap: 10 }, pressed && { opacity: 0.7 }]}>
      <Text style={home.workoutTitle}>{workout.title}</Text>
      <WorkoutProfile steps={workout.steps} height={110} label={`Leistungsprofil: ${workout.summary}`} ftpLine />
      <View style={layout.wrap}>
        <Text style={layout.number}>{formatDuration(workout.seconds)} · {workout.tss} TSS · {focusLabels[workout.focus]}</Text>
        <Difficulty value={workout.difficulty} />
      </View>
    </Pressable>
    <StartButton plan={toPlan(workout)} label="Workout starten" />
    <Button label="Anderer Vorschlag" icon="shuffle" variant="quiet" onPress={() => setVariant((current) => current + 1)} />
  </View>;
}

function FreeRideCard() {
  const { data } = useApp();
  const { ftp } = data.settings;
  const [chosen, setChosen] = useState<number | null>(null);
  const watts = chosen ?? clampFreeWatts(Math.round((ftp * 0.6) / 5) * 5);
  const zone = getPowerZone(watts / ftp);
  return <View style={layout.card}>
    <SectionTitle>Freie Fahrt</SectionTitle>
    <Stepper label="Zielleistung" value={String(watts)} unit="W" large onStep={(direction) => setChosen((current) => clampFreeWatts((current ?? watts) + direction * 5))} />
    <View style={home.zone}><View style={[home.zoneDot, { backgroundColor: zoneColors[zone.id - 1] }]} /><Text style={layout.muted}>Zone {zone.id}, {zone.name} · {Math.round((watts / ftp) * 100)} % FTP</Text></View>
    <StartButton plan={{ kind: 'free', title: 'Freie Fahrt' }} manualWatts={watts} label="Freie Fahrt starten" variant="secondary" />
  </View>;
}

function WeekCard() {
  const { data, navigate } = useApp();
  const week = useMemo(() => {
    const start = startOfWeek(new Date());
    return sumRides(data.rides.filter((ride) => new Date(ride.startedAt) >= start));
  }, [data.rides]);
  const load = useMemo(() => getTrainingLoad(data.rides), [data.rides]);
  const distance = formatDistance(week.distanceKm, data.settings.distanceUnit);
  return <View style={layout.card}>
    <SectionTitle>Diese Woche</SectionTitle>
    {week.rides ? <View style={layout.stats}>
      <Stat label="Zeit" value={formatDuration(week.seconds)} />
      <Stat label="Fahrten" value={String(week.rides)} />
      <Stat label="Belastung" value={String(week.tss)} unit="TSS" />
      <Stat label="Strecke" value={distance.value} unit={distance.unit} />
      {load.reliable ? <Stat label="Form" value={load.form > 0 ? `+${load.form}` : String(load.form)} /> : null}
    </View> : <Text style={layout.body}>Noch keine Fahrt in dieser Woche.</Text>}
    {data.rides.length ? <Button label="Zum Verlauf" variant="quiet" onPress={() => navigate('history')} style={home.link} /> : null}
  </View>;
}

const home = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordmark: { color: colors.ink, fontSize: 24, lineHeight: 30, fontStyle: 'italic', fontWeight: '900', letterSpacing: -0.8 },
  greeting: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  workoutTitle: { color: colors.ink, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.4 },
  columns: { flexDirection: 'row', gap: 24 },
  stack: { gap: 24 },
  column: { flexGrow: 1, flexBasis: 0 },
  zone: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  zoneDot: { width: 12, height: 12, borderRadius: 4 },
  link: { alignSelf: 'flex-start', marginLeft: -12 },
});
