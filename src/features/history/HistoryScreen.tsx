import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import type { CompletedRide, RideSample } from '@/domain/history';
import { getCompletedRides } from '@/domain/history';
import { colors } from '@/theme/colors';
import { MotionPressable } from '@/ui/MotionPressable';
import { historyStyles as styles } from './history-styles';

const monthFormatter = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const dateFormatter = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')} h` : `${minutes} min`;
};

const formatShortDuration = (seconds: number) => `${Math.round(seconds / 60)} min`;
const formatMonthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const getMonthKey = (startedAt: string) => formatMonthKey(new Date(startedAt));
const getMonthLabel = (key: string) => {
  const [year, month] = key.split('-').map(Number);
  return monthFormatter.format(new Date(year, month - 1, 1));
};
const getCurrentMonthKey = () => formatMonthKey(new Date());

function summarize(rides: CompletedRide[]) {
  const totalSeconds = rides.reduce((total, ride) => total + ride.durationSeconds, 0);
  const totalDistance = rides.reduce((total, ride) => total + ride.distanceKm, 0);
  const averagePower = rides.length === 0 ? 0 : Math.round(rides.reduce((total, ride) => total + ride.averagePower, 0) / rides.length);
  return { totalSeconds, totalDistance, averagePower, count: rides.length };
}

function SummaryStat({ value, label, secondary = false }: { value: string; label: string; secondary?: boolean }) {
  return <View style={styles.summaryStat}><Text style={[styles.summaryValue, secondary && styles.summaryValueSecondary]}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>;
}

function Summary({ currentRides, allRides }: { currentRides: CompletedRide[]; allRides: CompletedRide[] }) {
  const current = summarize(currentRides);
  const alltime = summarize(allRides);
  return <View style={styles.summary} accessibilityRole="summary">
    <View style={styles.summaryBlock}>
      <View style={styles.summaryHeader}><Text style={styles.summaryHeading}>{getMonthLabel(getCurrentMonthKey())}</Text><Text style={styles.summaryHint}>aktueller Monat</Text></View>
      <View style={styles.summaryGrid}><SummaryStat value={formatDuration(current.totalSeconds)} label="Zeit" /><SummaryStat value={`${current.totalDistance.toFixed(1)} km`} label="Distanz" /><SummaryStat value={String(current.count)} label="Fahrten" /><SummaryStat value={`${current.averagePower} W`} label="Ø Leistung" /></View>
    </View>
    <View style={[styles.summaryBlock, styles.summaryBlockSecondary]}>
      <View style={styles.summaryHeader}><Text style={[styles.summaryHeading, styles.summaryHeadingSecondary]}>Alltime</Text><Text style={styles.summaryHint}>alle abgeschlossenen Fahrten</Text></View>
      <View style={styles.summaryGrid}><SummaryStat secondary value={formatDuration(alltime.totalSeconds)} label="Zeit" /><SummaryStat secondary value={`${alltime.totalDistance.toFixed(1)} km`} label="Distanz" /><SummaryStat secondary value={String(alltime.count)} label="Fahrten" /><SummaryStat secondary value={`${alltime.averagePower} W`} label="Ø Leistung" /></View>
    </View>
  </View>;
}

function groupByMonth(rides: CompletedRide[]) {
  const grouped = new Map<string, CompletedRide[]>();
  rides.forEach((ride) => {
    const key = getMonthKey(ride.startedAt);
    grouped.set(key, [...(grouped.get(key) ?? []), ride]);
  });
  return [...grouped.entries()].sort(([a], [b]) => b.localeCompare(a));
}

function RideRow({ ride, onPress }: { ride: CompletedRide; onPress: () => void }) {
  const isGreen = ride.subtitle === 'Endurance' || ride.subtitle === 'Regeneration';
  return <MotionPressable accessibilityRole="button" accessibilityLabel={`${ride.title}, ${dateFormatter.format(new Date(ride.startedAt))}, ${formatShortDuration(ride.durationSeconds)}, ${ride.distanceKm.toFixed(1)} Kilometer`} onPress={onPress} style={styles.rideRow}>
    <View style={[styles.rideMarker, isGreen && styles.rideMarkerGreen]}><Text style={[styles.rideMarkerText, isGreen && styles.rideMarkerTextGreen]}>{ride.subtitle === 'Intervalle' ? '↗' : '⌁'}</Text></View>
    <View style={styles.rideCopy}><Text style={styles.rideTitle} numberOfLines={1}>{ride.title}</Text><Text style={styles.rideMeta}>{dateFormatter.format(new Date(ride.startedAt))} · {formatShortDuration(ride.durationSeconds)} · {ride.averagePower} W Ø</Text></View>
    <Text style={styles.rideDistance}>{ride.distanceKm.toFixed(1)} km</Text><Text style={styles.rideChevron}>›</Text>
  </MotionPressable>;
}

function HistoryEmptyState() {
  return <View style={styles.emptyState} accessibilityRole="text"><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>↗</Text></View><Text style={styles.emptyTitle}>Noch keine abgeschlossenen Fahrten</Text><Text style={styles.emptyCopy}>Starte dein erstes Workout. Sobald es vollständig beendet und gespeichert ist, findest du hier Zeit, Distanz und deine Trainingskurven.</Text></View>;
}

function MonthSection({ monthKey, rides, collapsed, onToggle, onOpenRide }: { monthKey: string; rides: CompletedRide[]; collapsed: boolean; onToggle: () => void; onOpenRide: (ride: CompletedRide) => void }) {
  const total = summarize(rides);
  return <View style={styles.monthSection}>
    <MotionPressable accessibilityRole="button" accessibilityState={{ expanded: !collapsed }} accessibilityLabel={`${getMonthLabel(monthKey)} ${collapsed ? 'öffnen' : 'schließen'}`} onPress={onToggle} style={[styles.monthButton, !collapsed && styles.monthButtonExpanded]}>
      <View style={[styles.monthIcon, !collapsed && styles.monthIconExpanded]}><Text style={[styles.monthIconText, !collapsed && styles.monthIconTextExpanded]}>{collapsed ? '›' : '⌄'}</Text></View>
      <View style={styles.monthCopy}><Text style={styles.monthTitle}>{getMonthLabel(monthKey)}</Text><Text style={styles.monthMeta}>{rides.length} {rides.length === 1 ? 'Fahrt' : 'Fahrten'} · {total.totalDistance.toFixed(1)} km</Text></View>
      <Text style={styles.monthChevron}>{collapsed ? '›' : '⌃'}</Text>
    </MotionPressable>
    {!collapsed && <View style={styles.rides}>{rides.map((ride) => <RideRow key={ride.id} ride={ride} onPress={() => onOpenRide(ride)} />)}</View>}
  </View>;
}

function valueRange(samples: RideSample[], key: keyof Pick<RideSample, 'heartRate' | 'power'>) {
  const values = samples.map((sample) => sample[key]);
  return { min: Math.min(...values), max: Math.max(...values) };
}

function LineChart({ samples, metric, color, label, unit }: { samples: RideSample[]; metric: 'heartRate' | 'power'; color: string; label: string; unit: string }) {
  const range = valueRange(samples, metric);
  const span = Math.max(range.max - range.min, 1);
  const points = samples.map((sample, index) => ({ x: samples.length === 1 ? 0 : (index / (samples.length - 1)) * 100, y: 100 - ((sample[metric] - range.min) / span) * 100 }));
  return <View style={styles.chartCard}>
    <View style={styles.chartLegend}><View style={[styles.chartLegendDot, { backgroundColor: color }]} /><Text style={styles.chartLegendText}>{label} · {unit}</Text></View>
    <View style={styles.chart}>
      <View style={[styles.chartGrid, { top: '0%' }]} /><View style={[styles.chartGrid, { top: '50%' }]} /><View style={[styles.chartGrid, { top: '100%' }]} />
      <View style={styles.chartAxis}><Text style={styles.chartAxisText}>{Math.round(range.max)}</Text><Text style={styles.chartAxisText}>{Math.round((range.min + range.max) / 2)}</Text><Text style={styles.chartAxisText}>{Math.round(range.min)}</Text></View>
      <View style={styles.chartPlot}>{points.slice(1).map((point, index) => { const previous = points[index]; const dx = point.x - previous.x; const dy = point.y - previous.y; return <View key={`${index}-${point.x}`} style={[styles.lineSegment, { backgroundColor: color, left: `${previous.x}%`, top: `${previous.y}%`, width: `${Math.max(dx, 1)}%`, transform: [{ rotate: `${Math.atan2(dy, dx) * (180 / Math.PI)}deg` }] }]} />; })}</View>
      <View style={styles.chartXAxis}><Text style={styles.chartXAxisText}>0:00</Text><Text style={styles.chartXAxisText}>{formatDuration(samples[Math.floor(samples.length / 2)]?.elapsedSeconds ?? 0)}</Text><Text style={styles.chartXAxisText}>{formatDuration(samples[samples.length - 1]?.elapsedSeconds ?? 0)}</Text></View>
    </View>
  </View>;
}

function IntervalChart({ ride }: { ride: CompletedRide }) {
  const maxPower = Math.max(...ride.intervals.map((interval) => interval.averagePower), 1);
  return <View style={styles.chartCard}><View style={styles.chartLegend}><View style={[styles.chartLegendDot, { backgroundColor: colors.accentDark }]} /><Text style={styles.chartLegendText}>Durchschnittliche Leistung je Intervall</Text></View><View style={styles.intervalChart}>{ride.intervals.map((interval) => <View key={interval.id} style={styles.intervalBarWrap}><View style={[styles.intervalBar, interval.type === 'interval' && styles.intervalBarInterval, interval.type === 'recovery' && styles.intervalBarRecovery, { height: `${Math.max((interval.averagePower / maxPower) * 100, 7)}%` }]} /><Text style={styles.intervalBarLabel}>{interval.averagePower}</Text></View>)}</View><View style={styles.intervalLabels}>{ride.intervals.map((interval) => <Text key={interval.id} style={styles.intervalLabel} numberOfLines={1}>{interval.name}</Text>)}</View></View>;
}

function RideDetail({ ride, onBack }: { ride: CompletedRide; onBack: () => void }) {
  return <View style={styles.detailScreen}>
    <View style={styles.detailHeader}><MotionPressable accessibilityRole="button" accessibilityLabel="Zurück zum Verlauf" onPress={onBack} style={styles.backButton}><Text style={styles.backButtonText}>‹</Text></MotionPressable><View style={styles.detailHeaderCopy}><Text style={styles.detailHeaderLabel}>TRAININGSABSCHLUSS</Text><Text style={styles.detailHeaderTitle}>{dateFormatter.format(new Date(ride.startedAt))}</Text></View></View>
    <View style={styles.detailIntro}><Text style={styles.detailTitle}>{ride.title}</Text><Text style={styles.detailSubtitle}>{ride.subtitle} · vollständig abgeschlossen · {formatDuration(ride.durationSeconds)}</Text></View>
    <View style={styles.facts}><View style={styles.fact}><Text style={styles.factValue}>{ride.distanceKm.toFixed(1)} km</Text><Text style={styles.factLabel}>Distanz</Text></View><View style={styles.fact}><Text style={styles.factValue}>{ride.averagePower} W</Text><Text style={styles.factLabel}>Ø Leistung</Text></View><View style={styles.fact}><Text style={styles.factValue}>{ride.normalizedPower} W</Text><Text style={styles.factLabel}>Belastung</Text></View><View style={styles.fact}><Text style={styles.factValue}>{ride.averageCadence}</Text><Text style={styles.factLabel}>Ø rpm</Text></View><View style={styles.fact}><Text style={styles.factValue}>{(ride.distanceKm / (ride.durationSeconds / 3600)).toFixed(1)}</Text><Text style={styles.factLabel}>Ø km/h</Text></View><View style={styles.fact}><Text style={styles.factValue}>{ride.calories}</Text><Text style={styles.factLabel}>kcal</Text></View></View>
    <View style={styles.chartSection}><View style={styles.chartHeading}><Text style={styles.chartTitle}>Herzfrequenz</Text><Text style={styles.chartHint}>Ø {ride.averageHeartRate} · max. {ride.maxHeartRate} bpm</Text></View><LineChart samples={ride.samples} metric="heartRate" color={colors.red} label="Herzfrequenz" unit="bpm" /></View>
    <View style={styles.chartSection}><View style={styles.chartHeading}><Text style={styles.chartTitle}>Leistung</Text><Text style={styles.chartHint}>Ø {ride.averagePower} · max. {ride.maxPower} W</Text></View><LineChart samples={ride.samples} metric="power" color={colors.blue} label="Leistung" unit="Watt" /></View>
    <View style={styles.chartSection}><View style={styles.chartHeading}><Text style={styles.chartTitle}>Intervalle</Text><Text style={styles.chartHint}>{ride.intervals.length} Abschnitte</Text></View><IntervalChart ride={ride} /></View>
    <View style={styles.detailNote}><Text style={styles.detailNoteText}>Aufgezeichnete Werte aus {ride.samples.length} Zeitpunkten. Abgebrochene oder unvollständige Trainings werden nicht in den Verlauf übernommen.</Text></View>
  </View>;
}

export function HistoryScreen({ rides = getCompletedRides() }: { rides?: CompletedRide[] }) {
  const [selectedRide, setSelectedRide] = useState<CompletedRide | null>(null);
  const visibleRides = useMemo(() => getCompletedRides(rides), [rides]);
  const groupedRides = useMemo(() => groupByMonth(visibleRides), [visibleRides]);
  const currentMonthKey = getCurrentMonthKey();
  const currentRides = visibleRides.filter((ride) => getMonthKey(ride.startedAt) === currentMonthKey);
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});

  if (selectedRide) return <RideDetail ride={selectedRide} onBack={() => setSelectedRide(null)} />;

  return <View style={styles.screen}>
    <View style={styles.header}><Text style={styles.eyebrow}>VERLAUF</Text><Text style={styles.title}>Deine Fahrten</Text><Text style={styles.intro}>Abgeschlossene Trainings, sauber nach Monaten geordnet.</Text></View>
    {visibleRides.length === 0 ? <HistoryEmptyState /> : <><Summary currentRides={currentRides} allRides={visibleRides} /><View style={styles.filterRow}><Text style={styles.filterLabel}>Trainings</Text><Text style={styles.filterHint}>Monatsansicht</Text></View><View style={styles.monthList}>{groupedRides.map(([monthKey, monthRides]) => <MonthSection key={monthKey} monthKey={monthKey} rides={monthRides} collapsed={collapsedMonths[monthKey] ?? monthKey !== currentMonthKey} onToggle={() => setCollapsedMonths((current) => ({ ...current, [monthKey]: !(current[monthKey] ?? monthKey !== currentMonthKey) }))} onOpenRide={setSelectedRide} />)}</View></>}
  </View>;
}
