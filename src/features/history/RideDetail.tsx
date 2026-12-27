import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { suggestFtp, type LapResult } from '@/domain/history';
import { getRouteTemplate } from '@/features/routes/route-picker-data';
import { useApp } from '@/state/app-context';
import { saveRideAsTcx } from '@/state/files';
import { colors } from '@/theme/colors';
import { LineChart } from '@/ui/charts';
import { useDialog } from '@/ui/Dialog';
import { formatClock, formatDateTime, formatDistance } from '@/ui/format';
import { Button, Notice, ScreenHeader, SectionTitle, Stat } from '@/ui/kit';
import { layout, useIsWide } from '@/ui/layout';

const bestLabels = { '5': '5 s', '60': '1 min', '300': '5 min', '1200': '20 min' } as const;

export function RideDetail({ id }: { id: string }) {
  const { data, back, navigate } = useApp();
  const showDialog = useDialog();
  const isWide = useIsWide();
  const ride = data.rides.find((item) => item.id === id);
  const goBack = () => back('history');
  if (!ride) return <ScrollView style={layout.fill} contentContainerStyle={layout.page}><ScreenHeader title="Fahrt nicht gefunden" onBack={goBack} /></ScrollView>;

  const { samples } = ride;
  const distance = formatDistance(ride.distanceKm, data.settings.distanceUnit);
  const newFtp = suggestFtp(ride, data.settings.ftp);
  const canRepeat = ride.kind === 'workout' ? data.workouts.some((workout) => workout.id === ride.planId) : ride.kind === 'route' && Boolean(ride.planId && getRouteTemplate(ride.planId));
  const hasHeartRate = ride.averageHeartRate !== null;
  const remove = () => showDialog({
    title: 'Fahrt löschen?',
    message: 'Kurven und Kennzahlen dieser Fahrt gehen verloren. Das lässt sich nicht rückgängig machen.',
    actions: [{ label: 'Löschen', variant: 'danger', onPress: () => { goBack(); data.deleteRide(ride.id); } }, { label: 'Abbrechen', variant: 'secondary' }],
  });

  return <ScrollView style={layout.fill} contentContainerStyle={layout.page}>
    <View>
      <ScreenHeader title={ride.title} onBack={goBack} />
      <Text style={layout.muted}>{formatDateTime(ride.startedAt)}{ride.completed ? '' : ' · vorzeitig beendet'}</Text>
    </View>
    {newFtp ? <Notice action={<Button label={`FTP auf ${newFtp} W setzen`} variant="secondary" onPress={() => data.updateSettings({ ftp: newFtp })} />}>
      {`Deine besten 20 Minuten sprechen für ${newFtp} W FTP. Eingestellt sind ${data.settings.ftp} W.`}
    </Notice> : null}
    <View style={layout.stats}>
      <Stat label="Zeit" value={formatClock(ride.seconds)} size="large" />
      <Stat label="Durchschnitt" value={String(ride.averagePower)} unit="W" size="large" />
      <Stat label="Belastung" value={String(ride.tss)} unit="TSS" size="large" />
      <Stat label="Strecke" value={distance.value} unit={distance.unit} size="large" />
    </View>
    <View style={layout.stats}>
      <Stat label="Normalisiert" value={String(ride.normalizedPower)} unit="W" />
      <Stat label="Intensität" value={String(Math.round(ride.intensityFactor * 100))} unit="% FTP" />
      <Stat label="Maximum" value={String(ride.maxPower)} unit="W" />
      {hasHeartRate ? <Stat label="Puls, Mittel und Maximum" value={`${ride.averageHeartRate} / ${ride.maxHeartRate}`} unit="bpm" /> : null}
      <Stat label="Trittfrequenz" value={String(ride.averageCadence)} unit="rpm" />
      <Stat label="Arbeit" value={String(ride.kilojoules)} unit="kJ" />
    </View>
    {samples ? <>
      <View style={layout.section}><SectionTitle>Leistung</SectionTitle><LineChart values={samples.power} seconds={ride.seconds} color={colors.ink} unit="W" label={`Leistungsverlauf, im Mittel ${ride.averagePower} Watt`} /></View>
      {hasHeartRate ? <View style={layout.section}><SectionTitle>Puls</SectionTitle><LineChart values={samples.heartRate} seconds={ride.seconds} color={colors.red} unit="bpm" zeroIsGap label={`Pulsverlauf, im Mittel ${ride.averageHeartRate}`} /></View> : null}
      <View style={layout.section}><SectionTitle>Trittfrequenz</SectionTitle><LineChart values={samples.cadence} seconds={ride.seconds} color={colors.blue} unit="rpm" height={90} label={`Trittfrequenz, im Mittel ${ride.averageCadence}`} /></View>
    </> : <Text style={layout.muted}>Die Kurven dieser Fahrt wurden entfernt, weil der Browser-Speicher voll war.</Text>}
    {Object.keys(ride.bests).length ? <View style={layout.section}>
      <SectionTitle>Bestwerte dieser Fahrt</SectionTitle>
      <View style={layout.stats}>{(Object.keys(bestLabels) as Array<keyof typeof bestLabels>).map((key) => ride.bests[key] ? <Stat key={key} label={bestLabels[key]} value={String(ride.bests[key])} unit="W" /> : null)}</View>
    </View> : null}
    {ride.laps.length > 1 ? <Laps laps={ride.laps} hasHeartRate={hasHeartRate} /> : null}
    <View style={isWide ? layout.row : { gap: 10 }}>
      {canRepeat ? <Button label="Nochmal fahren" icon="play" variant="secondary" onPress={() => navigate(ride.kind === 'route' ? 'route' : 'workout', ride.planId)} /> : null}
      {samples ? <Button label="Als TCX speichern" icon="download" variant="secondary" onPress={() => void saveRideAsTcx(ride)} /> : null}
      <Button label="Fahrt löschen" icon="trash" variant="danger" onPress={remove} />
    </View>
    {samples ? <Text style={layout.muted}>Die TCX-Datei kannst du bei Strava, Garmin Connect oder intervals.icu hochladen.</Text> : null}
  </ScrollView>;
}

function Laps({ laps, hasHeartRate }: { laps: LapResult[]; hasHeartRate: boolean }) {
  return <View style={layout.section}>
    <SectionTitle>Abschnitte</SectionTitle>
    <View style={layout.list}>
      <View style={lap.row}>
        <Text style={[layout.muted, layout.grow]}>Abschnitt</Text><Text style={[layout.muted, lap.cell]}>Zeit</Text><Text style={[layout.muted, lap.cell]}>Ziel</Text><Text style={[layout.muted, lap.cell]}>Watt</Text>
        {hasHeartRate ? <Text style={[layout.muted, lap.cell]}>Puls</Text> : null}
      </View>
      {laps.map((item, index) => <View key={index} style={[lap.row, layout.divider]}>
        <Text numberOfLines={1} style={[layout.number, layout.grow]}>{item.name}</Text>
        <Text style={[layout.number, lap.cell]}>{formatClock(item.seconds)}</Text>
        <Text style={[layout.number, lap.cell, { color: colors.muted }]}>{item.targetWatts ?? '–'}</Text>
        <Text style={[layout.number, lap.cell]}>{item.averagePower}</Text>
        {hasHeartRate ? <Text style={[layout.number, lap.cell]}>{item.averageHeartRate ?? '–'}</Text> : null}
      </View>)}
    </View>
  </View>;
}

const lap = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 16 },
  cell: { width: 48, textAlign: 'right' },
});
