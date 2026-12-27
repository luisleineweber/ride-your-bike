import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Ride } from '@/domain/history';
import { getTrainingLoad, startOfWeek, sumRides } from '@/domain/training-load';
import { useApp } from '@/state/app-context';
import { WeekBars } from '@/ui/charts';
import { formatDay, formatDistance, formatDuration, formatMonth } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { Button, ScreenHeader, SectionTitle, Segmented, Stat } from '@/ui/kit';
import { layout } from '@/ui/layout';

const WEEKS = 8;
type Metric = 'time' | 'tss';

function getWeeks(rides: Ride[], metric: Metric) {
  return Array.from({ length: WEEKS }, (_, index) => {
    const start = startOfWeek(new Date());
    start.setDate(start.getDate() - (WEEKS - 1 - index) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const totals = sumRides(rides.filter((ride) => new Date(ride.startedAt) >= start && new Date(ride.startedAt) < end));
    return { label: `${start.getDate()}.${start.getMonth() + 1}.`, value: metric === 'time' ? Math.round(totals.seconds / 60) : totals.tss };
  });
}

function groupByMonth(rides: Ride[]) {
  const months = new Map<string, Ride[]>();
  [...rides].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).forEach((ride) => {
    const month = formatMonth(ride.startedAt);
    months.set(month, [...(months.get(month) ?? []), ride]);
  });
  return [...months];
}

/** What the difference between fitness and fatigue means for the next days. */
function describeForm(form: number) {
  if (form <= -20) return 'Du bist deutlich ermüdet. Plane Erholung ein.';
  if (form < -5) return 'Du trainierst produktiv. Der Reiz ist höher als gewohnt.';
  if (form <= 10) return 'Belastung und Erholung sind im Gleichgewicht.';
  return 'Du bist ausgeruht. Ein guter Moment für einen Test oder eine harte Einheit.';
}

export function HistoryScreen() {
  const { data, navigate } = useApp();
  const { rides, settings } = data;
  const [metric, setMetric] = useState<Metric>('time');
  const weeks = useMemo(() => getWeeks(rides, metric), [rides, metric]);
  const months = useMemo(() => groupByMonth(rides), [rides]);
  const load = useMemo(() => getTrainingLoad(rides), [rides]);

  if (!rides.length) return <ScrollView style={layout.fill} contentContainerStyle={layout.page}>
    <ScreenHeader title="Verlauf" />
    <View style={history.empty}>
      <Text style={layout.title}>Noch keine Fahrten</Text>
      <Text style={[layout.muted, history.emptyText]}>Nach deiner ersten Fahrt siehst du hier Leistung, Puls, Bestwerte und deine Wochenbelastung.</Text>
      <Button label="Training auswählen" onPress={() => navigate('workouts')} />
    </View>
  </ScrollView>;

  return <ScrollView style={layout.fill} contentContainerStyle={layout.page}>
    <ScreenHeader title="Verlauf" />
    <View style={layout.card}>
      <Segmented label="Wochenwert" options={[{ value: 'time', label: 'Trainingszeit' }, { value: 'tss', label: 'Belastung' }]} value={metric} onChange={setMetric} />
      <WeekBars weeks={weeks} unit={metric === 'time' ? 'min' : 'TSS'} />
      <Text style={layout.muted}>{metric === 'time' ? 'Minuten' : 'TSS'} pro Woche, beschriftet mit dem Montag</Text>
    </View>
    <View style={layout.section}>
      <SectionTitle>Trainingszustand</SectionTitle>
      {load.reliable ? <>
        <View style={layout.stats}>
          <Stat label="Fitness, 42 Tage" value={String(load.fitness)} />
          <Stat label="Ermüdung, 7 Tage" value={String(load.fatigue)} />
          <Stat label="Form" value={load.form > 0 ? `+${load.form}` : String(load.form)} />
        </View>
        <Text style={layout.body}>{describeForm(load.form)}</Text>
      </> : <Text style={layout.muted}>Fitness und Form erscheinen nach vier Fahrten über mindestens zwei Wochen. Vorher wären die Werte nicht aussagekräftig.</Text>}
    </View>
    {months.map(([month, items]) => {
      const totals = sumRides(items);
      return <View key={month} style={layout.section}>
        <View style={history.month}><SectionTitle>{month}</SectionTitle><Text style={layout.muted}>{items.length} {items.length === 1 ? 'Fahrt' : 'Fahrten'} · {formatDuration(totals.seconds)} · {totals.tss} TSS</Text></View>
        <View style={layout.list}>{items.map((ride, index) => {
          const distance = formatDistance(ride.distanceKm, settings.distanceUnit);
          return <Pressable key={ride.id} accessibilityRole="button" onPress={() => navigate('history', ride.id)} style={({ pressed }) => [layout.listRow, index > 0 && layout.divider, pressed && layout.pressed]}>
            <View style={[layout.grow, { gap: 2 }]}>
              <Text numberOfLines={1} style={layout.title}>{ride.title}</Text>
              <Text style={layout.muted}>{formatDay(ride.startedAt)}{ride.completed ? '' : ' · vorzeitig beendet'}</Text>
              <Text style={layout.number}>{formatDuration(ride.seconds)} · {ride.averagePower} W · {distance.value} {distance.unit} · {ride.tss} TSS</Text>
            </View>
            <Icon name="forward" size={20} />
          </Pressable>;
        })}</View>
      </View>;
    })}
  </ScrollView>;
}

const history = StyleSheet.create({
  empty: { alignItems: 'center', gap: 12, paddingVertical: 64 },
  emptyText: { maxWidth: 420, textAlign: 'center' },
  month: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 },
});
