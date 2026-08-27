import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, type AppStateStatus, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { TrainerMetrics } from '@/domain/trainer';
import type { RideSample } from '@/domain/history';
import { getActiveSegmentTargetWatts, getWorkoutSegmentTargetLabel, type WorkoutSegment } from '@/features/workouts/WorkoutCatalogScreen';
import { colors } from '@/theme/colors';
import { MotionPressable } from '@/ui/MotionPressable';

export type ActiveRideScreenProps = {
  title: string;
  segments: WorkoutSegment[];
  metrics: TrainerMetrics;
  trainerConnected: boolean;
  heartRateConnected: boolean;
  trainerControlSupported: boolean;
  onSetTargetPower: (watts: number) => void | Promise<void>;
  onReconnect: () => void | Promise<void>;
  onFinish: (result: RideFinishResult) => void;
};

type RideStatus = 'running' | 'paused' | 'background-paused' | 'control-error' | 'completed';

export type RideFinishResult = {
  completed: boolean;
  elapsedSeconds: number;
  startedAt: string;
  samples: RideSample[];
};

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export function ActiveRideScreen({ title, segments, metrics, trainerConnected, heartRateConnected, trainerControlSupported, onSetTargetPower, onReconnect, onFinish }: ActiveRideScreenProps) {
  const totalSeconds = useMemo(() => segments.reduce((total, segment) => total + segment.seconds, 0), [segments]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState<RideStatus>('running');
  const [controlError, setControlError] = useState<string>();
  const startedAtRef = useRef(Date.now());
  const startedAtIsoRef = useRef(new Date().toISOString());
  const pausedElapsedRef = useRef(0);
  const previousAppState = useRef<AppStateStatus>(AppState.currentState);
  const metricsRef = useRef(metrics);
  const elapsedRef = useRef(0);
  const samplesRef = useRef<RideSample[]>([]);
  metricsRef.current = metrics;

  const isPaused = status === 'paused' || status === 'background-paused' || status === 'control-error' || status === 'completed';
  const safeElapsed = Math.min(totalSeconds, Math.max(0, elapsedSeconds));
  let remainder = safeElapsed;
  let activeSegmentIndex = Math.max(0, segments.length - 1);
  for (let index = 0; index < segments.length; index += 1) {
    if (remainder < segments[index].seconds) {
      activeSegmentIndex = index;
      break;
    }
    remainder -= segments[index].seconds;
  }
  const activeSegment = segments[activeSegmentIndex];
  const activeRemaining = safeElapsed >= totalSeconds ? 0 : activeSegment ? Math.max(0, activeSegment.seconds - remainder) : 0;
  const activeElapsed = activeSegment ? (safeElapsed >= totalSeconds ? activeSegment.seconds : remainder) : 0;
  const activeTargetWatts = activeSegment ? getActiveSegmentTargetWatts(activeSegment, activeElapsed) : 0;
  const nextSegment = segments[activeSegmentIndex + 1];
  elapsedRef.current = safeElapsed;
  const progress = totalSeconds > 0 ? safeElapsed / totalSeconds : 0;

  useEffect(() => {
    if (isPaused || safeElapsed >= totalSeconds) return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 250);
    return () => clearInterval(timer);
  }, [isPaused, safeElapsed, totalSeconds]);

  useEffect(() => {
    if (safeElapsed >= totalSeconds && status !== 'completed') setStatus('completed');
  }, [safeElapsed, status, totalSeconds]);

  useEffect(() => {
    if (isPaused) return undefined;
    const recordSample = () => {
      const current = metricsRef.current;
      samplesRef.current.push({ elapsedSeconds: elapsedRef.current, power: current.power, heartRate: current.heartRate ?? 0, cadence: current.cadence, speed: current.speed });
    };
    recordSample();
    const timer = setInterval(recordSample, 5000);
    return () => clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasActive = previousAppState.current === 'active';
      previousAppState.current = nextState;
      if (wasActive && nextState !== 'active' && !isPaused) {
        pausedElapsedRef.current = safeElapsed;
        setStatus('background-paused');
      }
    });
    return () => subscription.remove();
  }, [isPaused, safeElapsed]);

  useEffect(() => {
    if (!trainerConnected && !isPaused) {
      pausedElapsedRef.current = safeElapsed;
      setStatus('background-paused');
    }
  }, [isPaused, safeElapsed, trainerConnected]);

  useEffect(() => {
    if (!activeSegment || isPaused || safeElapsed >= totalSeconds || !trainerControlSupported) return;
    let cancelled = false;
    setControlError(undefined);
    Promise.resolve(onSetTargetPower(activeTargetWatts)).catch(() => {
      if (!cancelled) {
        setControlError('Das Zielwatt konnte nicht an den Trainer gesendet werden.');
        setStatus('control-error');
      }
    });
    return () => { cancelled = true; };
  }, [activeSegment?.id, activeTargetWatts, isPaused, onSetTargetPower, safeElapsed, totalSeconds, trainerControlSupported]);

  const togglePause = () => {
    if (isPaused) {
      startedAtRef.current = Date.now() - pausedElapsedRef.current * 1000;
      setStatus('running');
      return;
    }
    pausedElapsedRef.current = safeElapsed;
    setStatus('paused');
  };

  const retryControl = () => {
    setStatus('running');
    setControlError(undefined);
  };

  const connectionMessage = !trainerConnected
    ? 'Trainer getrennt. Die Fahrt wurde pausiert, bis die Verbindung wiederhergestellt ist.'
    : !heartRateConnected
      ? 'Herzfrequenzsensor getrennt. Die Fahrt läuft weiter, Herzfrequenz wird als — angezeigt.'
      : undefined;

  return (
    <View style={rideStyles.screen}>
      <ScrollView contentContainerStyle={rideStyles.content} showsVerticalScrollIndicator={false}>
        <View style={rideStyles.header}>
          <View style={rideStyles.headerCopy}>
            <Text style={rideStyles.eyebrow}>AKTIVE FAHRT</Text>
            <Text style={rideStyles.title}>{title}</Text>
          </View>
          <View style={rideStyles.connectionState} accessibilityRole="text">
            <View style={[rideStyles.statusDot, !trainerConnected && rideStyles.statusDotError]} />
            <Text style={rideStyles.connectionText}>{trainerConnected ? 'Trainer verbunden' : 'Trainer getrennt'}</Text>
          </View>
        </View>

        {(connectionMessage || status === 'background-paused' || status === 'completed' || controlError || !trainerControlSupported) && (
          <View accessibilityLiveRegion="polite" style={[rideStyles.feedback, (!trainerConnected || controlError || !trainerControlSupported) && rideStyles.feedbackError]}>
            <Text style={rideStyles.feedbackTitle}>{!trainerConnected ? 'Verbindung unterbrochen' : status === 'completed' ? 'Workout abgeschlossen' : status === 'background-paused' ? 'Fahrt pausiert' : 'Steuerung prüfen'}</Text>
            <Text style={rideStyles.feedbackText}>{connectionMessage ?? controlError ?? (!trainerControlSupported ? 'Dieser Trainer liefert Messwerte, kann aber kein Zielwatt übernehmen.' : status === 'completed' ? 'Deine Fahrt ist bereit zum Speichern.' : 'Beim App-Wechsel wurde die Fahrt sicher pausiert.')}</Text>
            {!trainerConnected && <Pressable accessibilityRole="button" onPress={() => void onReconnect()} style={rideStyles.feedbackAction}><Text style={rideStyles.feedbackActionText}>Erneut verbinden</Text></Pressable>}
            {controlError && <Pressable accessibilityRole="button" onPress={retryControl} style={rideStyles.feedbackAction}><Text style={rideStyles.feedbackActionText}>Erneut versuchen</Text></Pressable>}
          </View>
        )}

        <View style={rideStyles.hero}>
          <Text style={rideStyles.segmentLabel}>{status === 'completed' ? 'Workout abgeschlossen' : activeSegment ? `${activeSegment.type} · Intervall ${activeSegmentIndex + 1}/${segments.length}` : 'Fahrt beendet'}</Text>
          <Text accessibilityLabel={`Aktuelle Leistung ${Math.round(metrics.power)} Watt`} style={rideStyles.power}>{Math.round(metrics.power)}<Text style={rideStyles.powerUnit}> W</Text></Text>
          <Text style={rideStyles.target}>{status === 'completed' ? 'Alle Intervalle abgeschlossen' : `Ziel ${activeTargetWatts} W`}</Text>
          <View style={rideStyles.timerRow}><Text style={rideStyles.timerLabel}>Noch</Text><Text style={rideStyles.timer}>{formatTime(activeRemaining)}</Text></View>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: progress }} style={rideStyles.progressTrack}><View style={[rideStyles.progressFill, { width: `${Math.round(progress * 100)}%` }]} /></View>
          <Text style={rideStyles.progressLabel}>{formatTime(safeElapsed)} von {formatTime(totalSeconds)} · {Math.round(progress * 100)} %</Text>
        </View>

        <View accessibilityLabel={`Intervall-Timeline, Intervall ${activeSegmentIndex + 1} von ${segments.length}`} style={rideStyles.timeline}>
          {segments.map((segment, index) => {
            const isCurrent = index === activeSegmentIndex;
            const isPast = index < activeSegmentIndex;
            return <View key={segment.id} style={[rideStyles.timelineSegment, { flex: Math.max(1, segment.seconds) }, isPast && rideStyles.timelinePast, isCurrent && rideStyles.timelineCurrent]} />;
          })}
        </View>
        <View style={rideStyles.timelineCopy}><Text style={rideStyles.timelineLabel}>{status === 'completed' ? 'Fertig' : activeSegment ? activeSegment.type : 'Fahrt'}</Text><Text style={rideStyles.nextText}>{status === 'completed' ? 'Fahrt speichern' : nextSegment ? `Als Nächstes: ${nextSegment.type} · ${getWorkoutSegmentTargetLabel(nextSegment)}` : 'Letztes Intervall'}</Text></View>

        <View style={rideStyles.metricsCard}>
          <LiveMetric label="Herzfrequenz" value={metrics.heartRate === undefined || !heartRateConnected ? '—' : `${Math.round(metrics.heartRate)} bpm`} tone="heart" />
          <LiveMetric label="Kadenz" value={`${Math.round(metrics.cadence)} rpm`} tone="blue" />
          <LiveMetric label="Geschwindigkeit" value={`${metrics.speed.toFixed(1)} km/h`} tone="green" />
        </View>

        <View style={rideStyles.factsCard}>
          <RideFact label="Gesamtdauer" value={formatTime(safeElapsed)} />
          <RideFact label="Distanz" value={`${(metrics.speed * safeElapsed / 3600).toFixed(1)} km`} />
          <RideFact label="Kalorien" value={`${Math.round(metrics.power * safeElapsed / 3600 * 0.9)} kcal`} />
          <RideFact label="Belastung" value={`${Math.round(progress * 100)} %`} />
        </View>
      </ScrollView>

      <View style={rideStyles.actions}>
        {status !== 'completed' && <MotionPressable accessibilityRole="button" accessibilityLabel={isPaused ? 'Fahrt fortsetzen' : 'Fahrt pausieren'} accessibilityState={{ disabled: !trainerConnected && !isPaused }} disabled={!trainerConnected && !isPaused} onPress={togglePause} style={rideStyles.pauseButton}><Text style={rideStyles.pauseButtonText}>{isPaused ? 'Fortsetzen' : 'Pause'}</Text></MotionPressable>}
        <Pressable accessibilityRole="button" accessibilityLabel={status === 'completed' ? 'Fahrt speichern' : 'Fahrt beenden'} onPress={() => onFinish({ completed: status === 'completed' || safeElapsed >= totalSeconds, elapsedSeconds: safeElapsed, startedAt: startedAtIsoRef.current, samples: samplesRef.current })} style={rideStyles.finishButton}><Text style={rideStyles.finishButtonText}>{status === 'completed' ? 'Fahrt speichern' : 'Beenden'}</Text></Pressable>
      </View>
    </View>
  );
}

function LiveMetric({ label, value, tone }: { label: string; value: string; tone: 'heart' | 'blue' | 'green' }) {
  return <View style={rideStyles.metric}><Text style={[rideStyles.metricValue, tone === 'heart' ? rideStyles.heart : tone === 'blue' ? rideStyles.blue : rideStyles.green]}>{value}</Text><Text style={rideStyles.metricLabel}>{label}</Text></View>;
}

function RideFact({ label, value }: { label: string; value: string }) {
  return <View style={rideStyles.fact}><Text style={rideStyles.factValue}>{value}</Text><Text style={rideStyles.factLabel}>{label}</Text></View>;
}

const rideStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, gap: 14, maxWidth: 960, width: '100%', alignSelf: 'center' },
  header: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.accentDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', marginTop: 3 },
  connectionState: { alignItems: 'flex-end', gap: 4, maxWidth: 145 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green },
  statusDotError: { backgroundColor: colors.red },
  connectionText: { color: colors.muted, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  feedback: { backgroundColor: colors.accentSoft, borderRadius: 14, padding: 14, gap: 5 },
  feedbackError: { backgroundColor: colors.redSoft },
  feedbackTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  feedbackText: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  feedbackAction: { alignSelf: 'flex-start', paddingVertical: 6 },
  feedbackActionText: { color: colors.accentDark, fontSize: 13, fontWeight: '800' },
  hero: { backgroundColor: colors.ink, borderRadius: 22, padding: 22, gap: 6 },
  segmentLabel: { color: colors.accent, fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  power: { color: '#fff', fontSize: 62, lineHeight: 68, fontWeight: '900', fontVariant: ['tabular-nums'] },
  powerUnit: { color: colors.accent, fontSize: 22, fontWeight: '800' },
  target: { color: '#cbd4df', fontSize: 16, fontWeight: '700' },
  timerRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  timerLabel: { color: '#9eabba', fontSize: 13, fontWeight: '700' },
  timer: { color: '#fff', fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progressTrack: { height: 8, backgroundColor: '#354153', borderRadius: 4, overflow: 'hidden', marginTop: 8 },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 4 },
  progressLabel: { color: '#9eabba', fontSize: 12, fontVariant: ['tabular-nums'] },
  timeline: { flexDirection: 'row', height: 14, gap: 3 },
  timelineSegment: { backgroundColor: colors.blue, borderRadius: 5, minWidth: 8 },
  timelinePast: { opacity: 0.28 },
  timelineCurrent: { backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.accentDark },
  timelineCopy: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  timelineLabel: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  nextText: { color: colors.muted, fontSize: 12, flexShrink: 1, textAlign: 'right' },
  metricsCard: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, paddingVertical: 18, borderWidth: 1, borderColor: colors.border },
  metric: { flex: 1, alignItems: 'center', paddingHorizontal: 8, gap: 5, borderRightWidth: 1, borderRightColor: colors.border },
  metricValue: { color: colors.ink, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center' },
  metricLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  heart: { color: colors.red },
  blue: { color: colors.blue },
  green: { color: colors.green },
  factsCard: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingVertical: 14 },
  fact: { width: '50%', paddingHorizontal: 16, paddingVertical: 8, gap: 3 },
  factValue: { color: colors.ink, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  factLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  pauseButton: { flex: 1, minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  pauseButtonText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  finishButton: { minHeight: 54, minWidth: 104, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.red, paddingHorizontal: 18 },
  finishButtonText: { color: colors.red, fontSize: 15, fontWeight: '800' },
  finishButtonCompleted: { flex: 1, borderWidth: 0, backgroundColor: colors.accent },
  finishButtonTextCompleted: { color: colors.ink, fontWeight: '900' },
});
