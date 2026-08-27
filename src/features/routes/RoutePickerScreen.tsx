import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { MotionPressable } from '@/ui/MotionPressable';
import {
  routeTemplates,
  suggestRoutes,
  type RouteFinish,
  type RouteRegion,
  type RouteSuggestion,
  type RouteSurface,
} from './route-picker-data';

export type RouteStartState = 'ready' | 'loading' | 'missing-connection' | 'unsupported-control' | 'error';

const surfaceOptions: Array<{ value: RouteSurface; label: string }> = [
  { value: 'asphalt', label: 'Asphalt' },
  { value: 'gravel', label: 'Gravel' },
  { value: 'cobble', label: 'Kopfstein' },
];

const finishOptions: Array<{ value: RouteFinish; label: string }> = [
  { value: 'flat', label: 'Flach' },
  { value: 'summit', label: 'Gipfel' },
  { value: 'wall', label: 'Rampe' },
  { value: 'sprint_flat', label: 'Sprint' },
];

const regionOptions: Array<{ value: 'all' | RouteRegion; label: string }> = [
  { value: 'all', label: 'Alle' },
  { value: 'virtual', label: 'Virtuell' },
  { value: 'real_world', label: 'Real' },
];

type RoutePickerScreenProps = {
  onBack: () => void;
  onStartRoute: (routeId: string) => void;
  startState: RouteStartState;
  startError?: string;
};

export function RoutePickerScreen({ onBack, onStartRoute, startState, startError }: RoutePickerScreenProps) {
  const [distanceMin, setDistanceMin] = useState(20);
  const [distanceMax, setDistanceMax] = useState(60);
  const [climbMin, setClimbMin] = useState(0);
  const [climbMax, setClimbMax] = useState(1000);
  const [surfaces, setSurfaces] = useState<RouteSurface[]>(surfaceOptions.map((option) => option.value));
  const [finishes, setFinishes] = useState<RouteFinish[]>(finishOptions.map((option) => option.value));
  const [region, setRegion] = useState<'all' | RouteRegion>('all');
  const [loopOnly, setLoopOnly] = useState(false);
  const [routes, setRoutes] = useState<RouteSuggestion[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const selectedRoute = useMemo(() => routes.find((route) => route.id === selectedRouteId), [routes, selectedRouteId]);

  const pickRoutes = () => {
    const suggestions = suggestRoutes({
      distanceMin,
      distanceMax,
      climbMin,
      climbMax,
      surfaces,
      finishes,
      region,
      loopOnly,
    });
    setRoutes(suggestions);
    setSelectedRouteId(suggestions[0]?.id ?? null);
  };

  const resetRoutes = () => {
    setDistanceMin(20);
    setDistanceMax(60);
    setClimbMin(0);
    setClimbMax(1000);
    setSurfaces(surfaceOptions.map((option) => option.value));
    setFinishes(finishOptions.map((option) => option.value));
    setRegion('all');
    setLoopOnly(false);
    setRoutes([]);
    setSelectedRouteId(null);
  };

  const toggleSurface = (value: RouteSurface) => {
    setSurfaces((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const toggleFinish = (value: RouteFinish) => {
    setFinishes((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  return <ScrollView style={routeStyles.screen} contentContainerStyle={routeStyles.content} showsVerticalScrollIndicator={false}>
    <View style={routeStyles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Zurück zu Workouts" onPress={onBack} style={routeStyles.backButton}>
        <Text style={routeStyles.backIcon}>‹</Text>
      </Pressable>
      <View style={routeStyles.headerCopy}>
        <Text style={routeStyles.title}>Route auswählen</Text>
        <Text style={routeStyles.count}>{routeTemplates.length} Routen verfügbar</Text>
      </View>
    </View>

    <View style={routeStyles.controlsCard}>
      <RangeControl label="Distanz" low={distanceMin} high={distanceMax} min={3} max={250} step={5} unit="km" onLowChange={setDistanceMin} onHighChange={setDistanceMax} />
      <RangeControl label="Höhenmeter" low={climbMin} high={climbMax} min={0} max={4000} step={25} unit="m" onLowChange={setClimbMin} onHighChange={setClimbMax} />
      <ChipGroup label="Untergrund" options={surfaceOptions} values={surfaces} onToggle={toggleSurface} />
      <ChipGroup label="Ziel" options={finishOptions} values={finishes} onToggle={toggleFinish} />
      <View style={routeStyles.filterGroup}>
        <Text style={routeStyles.filterLabel}>Region</Text>
        <View style={routeStyles.chips}>
          {regionOptions.map((option) => {
            const selected = region === option.value;
            return <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => setRegion(option.value)} style={[routeStyles.chip, selected && routeStyles.chipSelected]}>
              <Text style={[routeStyles.chipText, selected && routeStyles.chipTextSelected]}>{option.label}</Text>
            </Pressable>;
          })}
        </View>
      </View>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: loopOnly }} onPress={() => setLoopOnly((current) => !current)} style={routeStyles.checkboxRow}>
        <View style={[routeStyles.checkbox, loopOnly && routeStyles.checkboxSelected]}>{loopOnly ? <Text style={routeStyles.checkboxMark}>✓</Text> : null}</View>
        <Text style={routeStyles.checkboxText}>Nur Rundkurse</Text>
      </Pressable>
      <View style={routeStyles.actionRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Routenfilter zurücksetzen" onPress={resetRoutes} style={routeStyles.resetButton}>
          <Text style={routeStyles.resetButtonText}>Zurücksetzen</Text>
        </Pressable>
        <MotionPressable accessibilityRole="button" accessibilityLabel="Passende Routen vorschlagen" onPress={pickRoutes} style={routeStyles.primaryButton}>
          <Text style={routeStyles.primaryButtonText}>Routen vorschlagen</Text>
          <Text style={routeStyles.primaryButtonArrow}>→</Text>
        </MotionPressable>
      </View>
    </View>

    <View style={routeStyles.resultsHeading}>
      <Text style={routeStyles.resultsTitle}>Vorschläge</Text>
      <Text accessibilityLiveRegion="polite" style={routeStyles.resultsCount}>{routes.length ? `${routes.length} passende Routen` : 'Noch keine Route ausgewählt'}</Text>
    </View>

    {routes.length ? <View style={routeStyles.resultList}>
      {routes.map((route) => <RouteResult key={route.id} route={route} selected={route.id === selectedRouteId} startState={startState} startError={startError} onSelect={() => setSelectedRouteId(route.id)} onStart={() => onStartRoute(route.id)} />)}
    </View> : <View style={routeStyles.emptyState}>
      <Text style={routeStyles.emptyIcon}>⌁</Text>
      <Text style={routeStyles.emptyTitle}>Route suchen</Text>
      <Text style={routeStyles.emptyText}>Stelle Distanz und Höhenmeter ein, um passende Routen zu sehen.</Text>
    </View>}

    {selectedRoute && startState === 'error' ? <Text accessibilityRole="alert" style={routeStyles.errorText}>{startError ?? 'Die Route konnte nicht gestartet werden.'}</Text> : null}
  </ScrollView>;
}

function RangeControl({ label, low, high, min, max, step, unit, onLowChange, onHighChange }: { label: string; low: number; high: number; min: number; max: number; step: number; unit: string; onLowChange: (value: number) => void; onHighChange: (value: number) => void }) {
  const safeLow = Math.min(low, high);
  const safeHigh = Math.max(low, high);
  const range = Math.max(1, max - min);
  const fillLeft = `${((safeLow - min) / range) * 100}%` as `${number}%`;
  const fillWidth = `${((safeHigh - safeLow) / range) * 100}%` as `${number}%`;
  const changeLow = (delta: number) => onLowChange(Math.min(safeHigh, Math.max(min, safeLow + delta)));
  const changeHigh = (delta: number) => onHighChange(Math.max(safeLow, Math.min(max, safeHigh + delta)));

  return <View style={routeStyles.rangeControl}>
    <View style={routeStyles.rangeHeader}><Text style={routeStyles.filterLabel}>{label}</Text><Text style={routeStyles.rangeValue}>{safeLow}–{safeHigh} {unit}</Text></View>
    <View style={routeStyles.rangeTrack}><View style={[routeStyles.rangeFill, { left: fillLeft, width: fillWidth }]} /></View>
    <View style={routeStyles.rangeAdjustRow}>
      <RangeAdjuster label="Von" value={`${safeLow} ${unit}`} onDecrease={() => changeLow(-step)} onIncrease={() => changeLow(step)} />
      <Text style={routeStyles.rangeDivider}>bis</Text>
      <RangeAdjuster label="Bis" value={`${safeHigh} ${unit}`} onDecrease={() => changeHigh(-step)} onIncrease={() => changeHigh(step)} />
    </View>
  </View>;
}

function RangeAdjuster({ label, value, onDecrease, onIncrease }: { label: string; value: string; onDecrease: () => void; onIncrease: () => void }) {
  return <View style={routeStyles.rangeAdjuster}>
    <Text style={routeStyles.rangeAdjusterLabel}>{label}</Text>
    <View style={routeStyles.rangeAdjusterControls}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} verringern`} onPress={onDecrease} style={routeStyles.stepButton}><Text style={routeStyles.stepButtonText}>−</Text></Pressable>
      <Text style={routeStyles.rangeAdjusterValue}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} erhöhen`} onPress={onIncrease} style={routeStyles.stepButton}><Text style={routeStyles.stepButtonText}>+</Text></Pressable>
    </View>
  </View>;
}

function ChipGroup<T extends string>({ label, options, values, onToggle }: { label: string; options: Array<{ value: T; label: string }>; values: T[]; onToggle: (value: T) => void }) {
  return <View style={routeStyles.filterGroup}>
    <Text style={routeStyles.filterLabel}>{label}</Text>
    <View style={routeStyles.chips}>
      {options.map((option) => {
        const selected = values.includes(option.value);
        return <Pressable key={option.value} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => onToggle(option.value)} style={[routeStyles.chip, selected && routeStyles.chipSelected]}>
          {selected ? <Text style={routeStyles.chipCheck}>✓</Text> : null}
          <Text style={[routeStyles.chipText, selected && routeStyles.chipTextSelected]}>{option.label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

function RouteResult({ route, selected, startState, startError, onSelect, onStart }: { route: RouteSuggestion; selected: boolean; startState: RouteStartState; startError?: string; onSelect: () => void; onStart: () => void }) {
  return <View style={[routeStyles.resultCard, selected && routeStyles.resultCardSelected]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${route.name}, ${route.distanceKm.toFixed(1)} Kilometer, ${Math.round(route.climbMeters)} Höhenmeter, Schwierigkeit ${route.difficulty.toFixed(1)} von 10`} accessibilityState={{ selected }} onPress={onSelect} style={routeStyles.resultButton}>
      <RouteProfile route={route} />
      <View style={routeStyles.resultMain}>
        <View style={routeStyles.resultTitleRow}><Text style={routeStyles.resultTitle}>{route.name}</Text><Text style={routeStyles.matchScore}>{route.matchScore}% passend</Text></View>
        <Text style={routeStyles.resultMeta}>{route.distanceKm.toFixed(1)} km · {Math.round(route.climbMeters)} m ↑ · Schwierigkeit {route.difficulty.toFixed(1)}/10</Text>
        <View style={routeStyles.resultTags}><Text style={routeStyles.resultTag}>{route.region}</Text><Text style={routeStyles.resultTag}>{surfaceLabel(route.surface)}</Text><Text style={routeStyles.resultTag}>{route.loop ? 'Rundkurs' : 'Punkt zu Punkt'}</Text></View>
      </View>
      <Text style={routeStyles.resultChevron}>{selected ? '⌃' : '›'}</Text>
    </Pressable>
    {selected ? <View style={routeStyles.resultDetail}>
      <View style={routeStyles.detailFacts}><Text style={routeStyles.detailFact}>{route.estimatedMinutes} min</Text><Text style={routeStyles.detailFact}>{route.estimatedTss} TSS</Text><Text style={routeStyles.detailFact}>max {route.maxGrade.toFixed(1)} %</Text></View>
      <Text style={routeStyles.detailCopy}>{finishLabel(route.finish)} · {route.loop ? 'Rundkurs' : 'Punkt zu Punkt'}</Text>
      <RouteStartButton state={startState} error={startError} onPress={onStart} />
    </View> : null}
  </View>;
}

function RouteProfile({ route }: { route: RouteSuggestion }) {
  const elevations = route.profile.map((point) => point[1]);
  const minElevation = Math.min(...elevations);
  const maxElevation = Math.max(...elevations);
  const elevationRange = Math.max(1, maxElevation - minElevation);
  return <View accessibilityRole="image" accessibilityLabel={`Höhenprofil für ${route.name}`} style={routeStyles.profile}>
    <View style={routeStyles.profileBars}>
      {route.profile.map(([_, elevation], index) => <View key={`${route.id}-${index}`} style={[routeStyles.profileBar, { height: Math.max(8, 8 + ((elevation - minElevation) / elevationRange) * 36) }]} />)}
    </View>
  </View>;
}

function RouteStartButton({ state, error, onPress }: { state: RouteStartState; error?: string; onPress: () => void }) {
  const disabled = state === 'loading' || state === 'missing-connection' || state === 'unsupported-control';
  const title = state === 'loading' ? 'Route wird gestartet' : state === 'missing-connection' ? 'Geräte verbinden' : state === 'unsupported-control' ? 'Steuerung nicht unterstützt' : state === 'error' ? 'Erneut versuchen' : 'Route starten';
  const hint = state === 'loading' ? 'Trainer wird vorbereitet' : state === 'missing-connection' ? 'Trainer und Herzfrequenzsensor werden benötigt' : state === 'unsupported-control' ? 'Dieser Trainer kann keine Zielwatt annehmen' : state === 'error' ? error ?? 'Bitte erneut versuchen' : 'Routeprofil mit Zielwatt starten';
  return <MotionPressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled, busy: state === 'loading' }} disabled={disabled} onPress={onPress} style={[routeStyles.startButton, disabled && routeStyles.startButtonDisabled, state === 'error' && routeStyles.startButtonError]}>
    <View style={routeStyles.startCopy}><Text style={[routeStyles.startTitle, disabled && routeStyles.startTextDisabled]}>{title}</Text><Text style={[routeStyles.startHint, disabled && routeStyles.startTextDisabled]}>{hint}</Text></View>
    <Text style={[routeStyles.startArrow, disabled && routeStyles.startTextDisabled]}>→</Text>
  </MotionPressable>;
}

function surfaceLabel(surface: RouteSurface) {
  return surfaceOptions.find((option) => option.value === surface)?.label ?? surface;
}

function finishLabel(finish: RouteFinish) {
  return finishOptions.find((option) => option.value === finish)?.label ?? finish;
}

const routeStyles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 16, paddingTop: 10, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.card },
  backIcon: { color: colors.ink, fontSize: 34, lineHeight: 36, fontWeight: '300', marginTop: -3 },
  headerCopy: { flex: 1, gap: 2 },
  title: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: '900', letterSpacing: -0.8 },
  count: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  controlsCard: { gap: 18, padding: 16, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  rangeControl: { gap: 10 },
  rangeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  filterLabel: { color: colors.ink, fontSize: 14, fontWeight: '900' },
  rangeValue: { color: colors.blue, fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] },
  rangeTrack: { height: 8, borderRadius: 4, backgroundColor: colors.background, overflow: 'hidden' },
  rangeFill: { position: 'absolute', top: 0, bottom: 0, borderRadius: 4, backgroundColor: colors.blue },
  rangeAdjustRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rangeAdjuster: { flex: 1, gap: 4 },
  rangeAdjusterLabel: { color: colors.muted, fontSize: 11, fontWeight: '800' },
  rangeAdjusterControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.background },
  stepButtonText: { color: colors.ink, fontSize: 22, lineHeight: 24, fontWeight: '700' },
  rangeAdjusterValue: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'] },
  rangeDivider: { color: colors.muted, fontSize: 12, fontWeight: '800', paddingTop: 17 },
  filterGroup: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.background },
  chipSelected: { backgroundColor: colors.blue },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: '800' },
  chipTextSelected: { color: '#ffffff' },
  chipCheck: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
  checkboxRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 7, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.background },
  checkboxSelected: { borderColor: colors.blue, backgroundColor: colors.blue },
  checkboxMark: { color: '#ffffff', fontSize: 16, lineHeight: 18, fontWeight: '900' },
  checkboxText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resetButton: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 14, backgroundColor: colors.background },
  resetButtonText: { color: colors.ink, fontSize: 12, fontWeight: '900' },
  primaryButton: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.accent },
  primaryButtonText: { color: colors.ink, fontSize: 14, fontWeight: '900' },
  primaryButtonArrow: { color: colors.ink, fontSize: 22, lineHeight: 24, fontWeight: '800' },
  resultsHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  resultsTitle: { color: colors.ink, fontSize: 22, lineHeight: 27, fontWeight: '900', letterSpacing: -0.45 },
  resultsCount: { color: colors.muted, fontSize: 12, fontWeight: '800', paddingBottom: 3 },
  resultList: { gap: 10 },
  resultCard: { borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  resultCardSelected: { borderColor: colors.blue },
  resultButton: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, minHeight: 92 },
  profile: { width: 88, height: 54, justifyContent: 'flex-end', overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: colors.border },
  profileBars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  profileBar: { flex: 1, minWidth: 2, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: colors.green },
  resultMain: { flex: 1, minWidth: 0, gap: 5 },
  resultTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resultTitle: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 19, fontWeight: '900' },
  matchScore: { color: colors.accentDark, fontSize: 10, fontWeight: '900' },
  resultMeta: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  resultTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  resultTag: { color: colors.muted, fontSize: 10, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 7, backgroundColor: colors.background },
  resultChevron: { color: colors.ink, fontSize: 25, lineHeight: 28, fontWeight: '300' },
  resultDetail: { gap: 11, paddingHorizontal: 12, paddingBottom: 12, paddingTop: 2 },
  detailFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  detailFact: { color: colors.ink, fontSize: 12, fontWeight: '900', fontVariant: ['tabular-nums'] },
  detailCopy: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  startButton: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.accent },
  startButtonDisabled: { backgroundColor: colors.background },
  startButtonError: { backgroundColor: colors.redSoft },
  startCopy: { flex: 1, gap: 2 },
  startTitle: { color: colors.ink, fontSize: 14, fontWeight: '900' },
  startHint: { color: colors.ink, fontSize: 11, lineHeight: 15, opacity: 0.72 },
  startTextDisabled: { color: colors.muted },
  startArrow: { color: colors.ink, fontSize: 24, lineHeight: 26, fontWeight: '800' },
  emptyState: { alignItems: 'center', gap: 7, padding: 22, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  emptyIcon: { color: colors.blue, fontSize: 30, lineHeight: 34 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '900' },
  emptyText: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  errorText: { color: colors.red, fontSize: 12, lineHeight: 17, fontWeight: '800' },
});
