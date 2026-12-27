import type { ReactNode } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { estimateRouteSeconds, routeFacts } from '@/domain/physics';
import { describeStep } from '@/domain/ride-engine';
import { focusBenefits, focusLabels, formatStepDuration, groupSteps, stepAverage, type WorkoutStep } from '@/domain/workout';
import { getPowerZone } from '@/domain/zones';
import { StartButton } from '@/features/ride/StartButton';
import { getRouteTemplate, type RouteSurface } from '@/features/routes/route-picker-data';
import { toPlan } from '@/features/workouts/to-plan';
import { useApp } from '@/state/app-context';
import { colors, zoneColors } from '@/theme/colors';
import { ElevationChart, WorkoutProfile } from '@/ui/charts';
import { useDialog } from '@/ui/Dialog';
import { formatDistance, formatDuration, formatGrade } from '@/ui/format';
import { Button, Difficulty, IconButton, ScreenHeader, SectionTitle, Stat } from '@/ui/kit';
import { layout } from '@/ui/layout';

function DetailLayout({ children, dock }: { children: ReactNode; dock?: ReactNode }) {
  return <View style={layout.fill}>
    <ScrollView style={layout.fill} contentContainerStyle={layout.page}>{children}</ScrollView>
    {dock ? <View style={layout.dock}>{dock}</View> : null}
  </View>;
}

export function WorkoutDetail({ id }: { id: string }) {
  const { data, back } = useApp();
  const showDialog = useDialog();
  const workout = data.workouts.find((item) => item.id === id);
  const goBack = () => back('workouts');
  if (!workout) return <DetailLayout><ScreenHeader title="Workout nicht gefunden" onBack={goBack} /><Text style={layout.body}>Das Workout gibt es nicht mehr.</Text></DetailLayout>;

  const isFavorite = data.favorites.includes(workout.id);
  const { ftp } = data.settings;
  const remove = () => showDialog({
    title: 'Workout löschen?',
    message: `„${workout.title}“ verschwindet aus deiner Bibliothek. Gefahrene Fahrten bleiben.`,
    actions: [{ label: 'Löschen', variant: 'danger', onPress: () => { goBack(); data.removeWorkout(workout.id); } }, { label: 'Abbrechen', variant: 'secondary' }],
  });
  return <DetailLayout dock={<StartButton plan={toPlan(workout)} label="Workout starten" />}>
    <ScreenHeader title={workout.title} onBack={goBack}>
      <IconButton icon={isFavorite ? 'starFilled' : 'star'} label={isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'} selected={isFavorite} onPress={() => data.toggleFavorite(workout.id)} />
    </ScreenHeader>
    <View style={{ gap: 6 }}>
      <WorkoutProfile steps={workout.steps} height={180} label={`Leistungsprofil: ${workout.summary}`} ftpLine />
      <Text style={layout.muted}>Gestrichelt: deine FTP, {ftp} W</Text>
    </View>
    <View style={layout.stats}>
      <Stat label="Dauer" value={formatDuration(workout.seconds)} />
      <Stat label="Belastung" value={String(workout.tss)} unit="TSS" />
      <Stat label="Intensität" value={String(Math.round(workout.intensityFactor * 100))} unit="% FTP" />
      <View style={{ gap: 10 }}><Text style={detail.statLabel}>Schwierigkeit</Text><Difficulty value={workout.difficulty} /></View>
    </View>
    <View style={{ gap: 4 }}>
      <SectionTitle>{focusLabels[workout.focus]}</SectionTitle>
      <Text style={[layout.body, detail.text]}>{focusBenefits[workout.focus]}</Text>
    </View>
    <View style={layout.section}>
      <SectionTitle>Ablauf</SectionTitle>
      <View style={layout.list}>
        {groupSteps(workout.steps).map((group, index) => <View key={index} style={[detail.group, index > 0 && layout.divider]}>
          {group.count > 1 ? <Text style={detail.count}>{group.count} ×</Text> : null}
          <View style={layout.grow}>{group.steps.map((step, position) => <StepRow key={position} step={step} ftp={ftp} />)}</View>
        </View>)}
      </View>
    </View>
    {workout.source ? <Text style={layout.muted}>
      Vorlage: {workout.source.url ? <Text accessibilityRole="link" onPress={() => void Linking.openURL(workout.source!.url!)} style={detail.link}>{workout.source.author}</Text> : workout.source.author}
    </Text> : null}
    {workout.origin === 'imported' ? <Button label="Workout löschen" icon="trash" variant="danger" onPress={remove} style={detail.start} /> : null}
  </DetailLayout>;
}

function StepRow({ step, ftp }: { step: WorkoutStep; ftp: number }) {
  const zone = getPowerZone(stepAverage(step));
  const low = Math.round(step.powerLow * ftp);
  const high = Math.round(step.powerHigh * ftp);
  return <View style={detail.step}>
    <View style={[detail.zone, { backgroundColor: zoneColors[zone.id - 1] }]} />
    <Text numberOfLines={1} style={[layout.body, layout.grow]}>{describeStep(step)}</Text>
    <Text style={layout.number}>{formatStepDuration(step.seconds)}</Text>
    <Text style={[layout.number, detail.watts]}>{low === high ? low : `${low}–${high}`} W</Text>
  </View>;
}

const surfaces: Record<RouteSurface, string> = { asphalt: 'Asphalt', gravel: 'Schotter', cobble: 'Kopfsteinpflaster' };

export function RouteDetail({ id }: { id: string }) {
  const { data, back } = useApp();
  const route = getRouteTemplate(id);
  const goBack = () => back('routes');
  if (!route) return <DetailLayout><ScreenHeader title="Route nicht gefunden" onBack={goBack} /></DetailLayout>;
  const { ftp, weightKg, distanceUnit } = data.settings;
  const facts = routeFacts(route.profile);
  const distance = formatDistance(facts.distanceKm, distanceUnit);
  const watts = Math.round(ftp * 0.7);
  return <DetailLayout dock={<StartButton plan={{ kind: 'route', id: route.id, title: route.name, profile: route.profile }} label="Route starten" />}>
    <ScreenHeader title={route.name} onBack={goBack} />
    <Text style={layout.muted}>{route.region} · {surfaces[route.surface]}</Text>
    <ElevationChart profile={route.profile} height={180} label={`Höhenprofil mit ${facts.climbMeters} Höhenmetern`} />
    <View style={layout.stats}>
      <Stat label="Strecke" value={distance.value} unit={distance.unit} />
      <Stat label="Anstieg" value={String(facts.climbMeters)} unit="m" />
      <Stat label="Steilste Stelle" value={formatGrade(facts.maxGrade)} />
      <Stat label={`Zeit bei ${watts} W`} value={formatDuration(estimateRouteSeconds(route.profile, watts, weightKg))} />
    </View>
    <Text style={[layout.body, detail.text]}>Der Trainer stellt die Steigung nach, und du schaltest wie draußen. Dein Tempo ergibt sich aus Leistung, Steigung und deinem Gewicht von {weightKg} kg.</Text>
  </DetailLayout>;
}

const detail = StyleSheet.create({
  statLabel: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  text: { maxWidth: 680 },
  group: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 16 },
  count: { width: 48, color: colors.ink, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42 },
  zone: { width: 8, height: 24, borderRadius: 4 },
  watts: { minWidth: 92, textAlign: 'right' },
  link: { color: colors.blue, textDecorationLine: 'underline' },
  start: { alignSelf: 'flex-start' },
});
