import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, PanResponder, Platform, Pressable, ScrollView, Share, Text, TextInput, useWindowDimensions, View } from 'react-native';

import type { TrainerMetrics } from '@/domain/trainer';
import { defaultUserSettings, loadUserSettings, percentToWatts, saveUserSettings, type UserSettings } from '@/profile/user-settings';
import { MockTrainer } from '@/trainers/mock-trainer';
import { BottomNav, type Tab } from '@/ui/BottomNav';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';
import { MotionPressable } from '@/ui/MotionPressable';
import { DeviceManagerScreen } from '@/features/devices/DeviceManagerScreen';
import { HistoryScreen } from '@/features/history/HistoryScreen';
import { HomeScreen } from '@/features/home/HomeScreen';
import { MoreScreen, type IntegrationStatus } from '@/features/settings/SettingsScreen';
import { ActiveRideScreen } from '@/features/ride/ActiveRideScreen';
import { createWorkoutSegments, getCatalogWorkout, IntervalSelectionScreen, WorkoutCatalogTabs, WorkoutDetailScreen, WorkoutPlayerEntryScreen, WorkoutSearchScreen, WorkoutStartButton, type WorkoutCategory, type WorkoutCollection, type WorkoutStartState } from '@/features/workouts/WorkoutCatalogScreen';
const mockTrainer = new MockTrainer();

type PlannedInterval = { id: string; name: string; watts: number; minutes: number };
type ActiveRide = { kind: 'workout' | 'free'; title: string; segments: ReturnType<typeof createWorkoutSegments> };

const initialIntervals: PlannedInterval[] = [
  { id: 'warmup', name: 'Warm-up', watts: 120, minutes: 5 },
  { id: 'steady', name: 'Grundlage', watts: 165, minutes: 8 },
  { id: 'tempo', name: 'Tempo', watts: 205, minutes: 6 },
  { id: 'recovery', name: 'Erholung', watts: 110, minutes: 3 },
  { id: 'finish', name: 'Finish', watts: 220, minutes: 5 },
];

const powerZoneColors = [colors.muted, colors.blue, colors.green, colors.accent, colors.red] as const;
const powerZoneNames = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'High intensity'] as const;

export default function App() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= 820;
  const isCompact = height < 900;
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [targetWatts, setTargetWatts] = useState(180);
  const [metrics, setMetrics] = useState<TrainerMetrics>({ power: 180, cadence: 92, speed: 28.6, heartRate: 148 });
  const [trainerConnected, setTrainerConnected] = useState(true);
  const [heartRateConnected, setHeartRateConnected] = useState(true);
  const [showDevices, setShowDevices] = useState(false);
  const [showWorkoutSearch, setShowWorkoutSearch] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [showPowerInput, setShowPowerInput] = useState(false);
  const [powerInputValue, setPowerInputValue] = useState('180');
  const [powerInputTarget, setPowerInputTarget] = useState<'target' | 'draft'>('target');
  const [selectedWorkoutCategory, setSelectedWorkoutCategory] = useState<WorkoutCategory | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [activeRide, setActiveRide] = useState<ActiveRide | null>(null);
  const [workoutStartState, setWorkoutStartState] = useState<WorkoutStartState>('ready');
  const [workoutStartError, setWorkoutStartError] = useState<string | undefined>();
  const [workoutCollection, setWorkoutCollection] = useState<WorkoutCollection>('structured');
  const [favoriteWorkoutIds, setFavoriteWorkoutIds] = useState<string[]>([]);
  const [recentWorkoutIds, setRecentWorkoutIds] = useState<string[]>([]);
  const [editingPlanTitle, setEditingPlanTitle] = useState<string | null>(null);
  const plannedIntervals = initialIntervals;
  const [draftWatts, setDraftWatts] = useState(180);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => loadUserSettings());
  const [ftpDraft, setFtpDraft] = useState(String(userSettings.ftp));
  const [appleHealthStatus, setAppleHealthStatus] = useState<IntegrationStatus>('disconnected');
  const [stravaStatus, setStravaStatus] = useState<IntegrationStatus>('disconnected');
  const trainerControlSupported = true;
  const setTrainerTargetPower = useCallback((watts: number) => mockTrainer.setTargetPower(watts), []);

  useEffect(() => {
    saveUserSettings(userSettings);
  }, [userSettings]);

  const updateUserSettings = (updates: Partial<UserSettings>) => {
    setUserSettings((current) => ({ ...current, ...updates }));
  };

  const startIntegrationAction = (status: IntegrationStatus, setStatus: (next: IntegrationStatus) => void) => {
    if (status === 'connecting') return;
    if (status === 'connected') {
      setStatus('disconnected');
      return;
    }
    setStatus('connecting');
    setTimeout(() => setStatus('connected'), 800);
  };

  const exportPersonalData = async () => {
    const payload = JSON.stringify({
      exportedAt: new Date().toISOString(),
      settings: userSettings,
      integrations: {
        appleHealth: appleHealthStatus,
        strava: stravaStatus,
      },
    }, null, 2);

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ride-your-bike-daten.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      Alert.alert('Daten exportiert', 'Die JSON-Datei wurde gespeichert.');
      return;
    }

    await Share.share({ title: 'Ride Your Bike Daten', message: payload });
  };

  const resetPersonalData = () => {
    Alert.alert('Persönliche Daten zurücksetzen', 'FTP, Herzfrequenz, Anzeigeoptionen und App-Verbindungen werden gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Zurücksetzen',
        style: 'destructive',
        onPress: () => {
          setUserSettings(defaultUserSettings);
          setAppleHealthStatus('disconnected');
          setStravaStatus('disconnected');
        },
      },
    ]);
  };

  useEffect(() => {
    const unsubscribe = mockTrainer.onMetrics(setMetrics);
    void mockTrainer.connect();
    return () => {
      unsubscribe();
      void mockTrainer.disconnect();
    };
  }, []);

  useEffect(() => {
    void mockTrainer.setTargetPower(targetWatts);
  }, [targetWatts]);

  useEffect(() => {
    setWorkoutStartState('ready');
    setWorkoutStartError(undefined);
  }, [selectedWorkoutId]);

  const updateTarget = (delta: number) => {
    setTargetWatts((value) => Math.min(2000, Math.max(0, value + delta)));
  };

  const toggleTrainer = async () => {
    if (trainerConnected) {
      await mockTrainer.disconnect();
    } else {
      await mockTrainer.connect();
    }
    setTrainerConnected((value) => !value);
  };

  const connectTrainer = useCallback(async () => {
    if (!trainerConnected) {
      await mockTrainer.connect();
      setTrainerConnected(true);
    }
  }, [trainerConnected]);

  const connectHeartRate = useCallback(async () => {
    if (!heartRateConnected) setHeartRateConnected(true);
  }, [heartRateConnected]);

  const openPlan = (planTitle?: string) => {
    setDraftWatts(targetWatts);
    setFtpDraft(String(userSettings.ftp));
    setEditingPlanTitle(typeof planTitle === 'string' ? planTitle : null);
    setShowPlan(true);
  };

  const openPowerInput = (value: number, target: 'target' | 'draft' = 'target') => {
    setPowerInputTarget(target);
    setPowerInputValue(String(Math.round(value)));
    setShowPowerInput(true);
  };

  const savePowerInput = () => {
    const parsed = Number(powerInputValue.replace(/[^0-9]/g, ''));
    const watts = Math.min(2000, Math.max(0, Math.round((Number.isFinite(parsed) ? parsed : 0) / 5) * 5));
    if (powerInputTarget === 'draft') setDraftWatts(watts);
    else setTargetWatts(watts);
    setShowPowerInput(false);
  };

  const saveFtpDraft = () => {
    const value = Math.min(500, Math.max(50, Math.round(Number(ftpDraft.replace(/[^0-9]/g, '')) || userSettings.ftp)));
    setFtpDraft(String(value));
    updateUserSettings({ ftp: value });
  };

  const savePlan = () => {
    const watts = Math.min(2000, Math.max(0, Math.round(draftWatts / 5) * 5));
    setTargetWatts(watts);
    if (!editingPlanTitle) {
      if (!trainerConnected) {
        Alert.alert('Trainer verbinden', 'Verbinde zuerst einen Indoor-Trainer, um die Fahrt zu starten.');
        return;
      }
      setActiveRide({
        kind: 'free',
        title: 'Freie Fahrt',
        segments: [{ id: 'free-ride', type: 'Steady', seconds: 60 * 60, targetWatts: watts }],
      });
      setActiveTab('player');
    }
    setEditingPlanTitle(null);
    setShowPlan(false);
  };

  const openWorkout = (workoutId: string) => {
    setShowWorkoutSearch(false);
    setRecentWorkoutIds((current) => [workoutId, ...current.filter((id) => id !== workoutId)].slice(0, 5));
    setSelectedWorkoutId(workoutId);
  };

  const toggleFavoriteWorkout = (workoutId: string) => {
    setFavoriteWorkoutIds((current) => current.includes(workoutId) ? current.filter((id) => id !== workoutId) : [...current, workoutId]);
  };

  const openWorkoutCollection = (collection: 'structured' | 'heartRate') => {
    setShowWorkoutSearch(false);
    setWorkoutCollection(collection);
    setSelectedWorkoutCategory(null);
    setSelectedWorkoutId(null);
    setActiveTab('workouts');
  };

  const startWorkout = async (workoutId: string) => {
    if (!trainerConnected || !heartRateConnected || !trainerControlSupported) return;
    setWorkoutStartError(undefined);
    setWorkoutStartState('loading');
    try {
      const workout = getCatalogWorkout(workoutId);
      if (!workout) throw new Error('Workout nicht gefunden.');
      await setTrainerTargetPower(targetWatts);
      setActiveRide({ kind: 'workout', title: workout.title, segments: createWorkoutSegments(workout, userSettings.ftp) });
      setActiveTab('player');
      setWorkoutStartState('ready');
    } catch {
      setWorkoutStartState('error');
      setWorkoutStartError('Der Trainer konnte nicht vorbereitet werden.');
    }
  };

  const finishRide = () => {
    Alert.alert('Fahrt beenden?', 'Die aktuelle Fahrt wird beendet und der Live-Modus geschlossen.', [
      { text: 'Weiterfahren', style: 'cancel' },
      { text: 'Beenden', style: 'destructive', onPress: () => { setActiveRide(null); setActiveTab('history'); } },
    ]);
  };

  const workoutStartStatus: WorkoutStartState = !trainerConnected || !heartRateConnected
    ? 'missing-connection'
    : !trainerControlSupported
      ? 'unsupported-control'
      : workoutStartState;
  const isWorkoutDetail = activeTab === 'workouts' && Boolean(selectedWorkoutId) && !activeRide;

  const pageContent = (
    <>
      {activeTab === 'home' && (
        <HomeScreen
          isWide={isWide}
          isCompact={isCompact}
          metrics={metrics}
          targetWatts={targetWatts}
          plannedIntervals={plannedIntervals}
          onOpenDevices={() => setShowDevices(true)}
          onOpenPlan={openPlan}
          onOpenPowerInput={(value) => openPowerInput(value)}
          onTargetChange={updateTarget}
          onOpenWorkoutCollection={openWorkoutCollection}
          trainerConnected={trainerConnected}
          heartRateConnected={heartRateConnected}
        />
      )}
      {activeTab === 'workouts' && (selectedWorkoutId ? <WorkoutDetailScreen workoutId={selectedWorkoutId} onBack={() => setSelectedWorkoutId(null)} ftp={userSettings.ftp} trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} trainerControlSupported={trainerControlSupported} startState={workoutStartStatus} startError={workoutStartError} onStartWorkout={() => void startWorkout(selectedWorkoutId)} showStartAction={false} isFavorite={favoriteWorkoutIds.includes(selectedWorkoutId)} onToggleFavorite={() => toggleFavoriteWorkout(selectedWorkoutId)} /> : selectedWorkoutCategory ? <IntervalSelectionScreen category={selectedWorkoutCategory} onBack={() => setSelectedWorkoutCategory(null)} onOpenWorkout={openWorkout} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} /> : showWorkoutSearch ? <WorkoutSearchScreen onBack={() => setShowWorkoutSearch(false)} onOpenWorkout={openWorkout} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} /> : <WorkoutCatalogTabs initialCollection={workoutCollection} onOpenPlan={openPlan} onOpenCategory={setSelectedWorkoutCategory} onOpenWorkout={openWorkout} onOpenSearch={() => setShowWorkoutSearch(true)} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} maxHeartRate={userSettings.maxHeartRate} onMaxHeartRateChange={(maxHeartRate) => updateUserSettings({ maxHeartRate })} heartRateConnected={heartRateConnected} />)}
      {activeTab === 'player' && (activeRide ? <ActiveRideScreen title={activeRide.title} segments={activeRide.segments} metrics={metrics} trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} trainerControlSupported={trainerControlSupported} onSetTargetPower={setTrainerTargetPower} onReconnect={connectTrainer} onFinish={finishRide} /> : <WorkoutPlayerEntryScreen onOpenWorkouts={() => setActiveTab('workouts')} />)}
      {activeTab === 'history' && <HistoryScreen />}
      {activeTab === 'more' && <MoreScreen settings={userSettings} onSettingsChange={updateUserSettings} onOpenDevices={() => setShowDevices(true)} appleHealthStatus={appleHealthStatus} stravaStatus={stravaStatus} onAppleHealthAction={() => startIntegrationAction(appleHealthStatus, setAppleHealthStatus)} onStravaAction={() => startIntegrationAction(stravaStatus, setStravaStatus)} onOpenHelp={() => Alert.alert('Hilfe & Support', 'Verbinde zuerst deine Geräte. FTP und maximale Herzfrequenz steuern die Zonen und Workout-Ziele.')} onOpenPrivacy={() => Alert.alert('Datenschutz', 'Einstellungen werden lokal auf diesem Gerät gespeichert. Daten werden nur über eine von dir aktivierte Verbindung exportiert.')} onExportData={() => void exportPersonalData()} onResetPersonalData={resetPersonalData} />}
    </>
  );

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {isWorkoutDetail ? (
        <View style={styles.detailLayout}>
          <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, styles.detailScrollContent, isWide && styles.wideContent]} showsVerticalScrollIndicator={false}>{pageContent}</ScrollView>
          <View style={styles.workoutStartDock}><WorkoutStartButton workoutTitle="Workout" state={workoutStartStatus} errorMessage={workoutStartError} onPress={() => { if (selectedWorkoutId) void startWorkout(selectedWorkoutId); }} /></View>
        </View>
      ) : activeTab === 'home' ? (
        isWide ? <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, styles.homeScrollContent, styles.wideContent]} showsVerticalScrollIndicator={false}>{pageContent}</ScrollView> : <View style={[styles.content, styles.homeContent, isCompact && styles.homeContentCompact]}>{pageContent}</View>
      ) : activeTab === 'workouts' ? (
        <View style={[styles.content, styles.workoutListContent, isWide && styles.wideContent]}>{pageContent}</View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, isWide && styles.wideContent]} showsVerticalScrollIndicator={false}>
          {pageContent}
        </ScrollView>
      )}

      <BottomNav hidden={Boolean(activeRide)} activeTab={activeTab} onChange={(tab) => { setActiveTab(tab); if (tab !== 'workouts') setShowWorkoutSearch(false); }} />

      <Modal visible={showDevices} animationType="slide" onRequestClose={() => setShowDevices(false)}>
        <DeviceManagerScreen trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} onToggleTrainer={toggleTrainer} onToggleHeartRate={() => setHeartRateConnected((value) => !value)} onConnectTrainer={connectTrainer} onConnectHeartRate={connectHeartRate} onClose={() => setShowDevices(false)} />
      </Modal>

      <Modal visible={showPlan} transparent animationType="slide" onRequestClose={() => setShowPlan(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismissArea} onPress={() => setShowPlan(false)} />
          <View style={[styles.sheet, styles.planSheet]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View><Text style={styles.sheetEyebrow}>{editingPlanTitle ? 'EIGENEN PLAN' : 'LEISTUNG WÄHLEN'}</Text><Text style={styles.sheetTitle}>{editingPlanTitle ? `${editingPlanTitle} bearbeiten` : 'Watt-Ziel setzen'}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Wattplanung schließen" onPress={() => setShowPlan(false)} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
            </View>
            <Text style={styles.sheetIntro}>Wähle eine Leistungsstufe für deine nächste Runde.</Text>
            <View style={styles.ftpQuickRow}><View style={styles.ftpQuickCopy}><Text style={styles.ftpQuickLabel}>FTP</Text><Text style={styles.ftpQuickHint}>Zonen anpassen</Text></View><View style={styles.ftpQuickInputWrap}><TextInput accessibilityLabel="FTP einstellen" value={ftpDraft} onChangeText={(value) => setFtpDraft(value.replace(/[^0-9]/g, ''))} onBlur={saveFtpDraft} keyboardType="number-pad" selectTextOnFocus style={styles.ftpQuickInput} maxLength={3} /><Text style={styles.ftpQuickUnit}>W</Text></View></View>
            <Text style={styles.powerSectionLabel}>LEISTUNGSSTUFEN</Text>
            <PowerSlider ftp={userSettings.ftp} value={draftWatts} onChange={setDraftWatts} onOpenInput={(value) => openPowerInput(value, 'draft')} />
            <MotionPressable accessibilityRole="button" onPress={savePlan} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Ziel übernehmen</Text><Text style={styles.primaryButtonArrow}>→</Text></MotionPressable>
          </View>
        </View>
      </Modal>
      <Modal visible={showPowerInput} transparent animationType="fade" onRequestClose={() => setShowPowerInput(false)}>
        <View style={styles.modalBackdrop}><Pressable style={styles.modalDismissArea} onPress={() => setShowPowerInput(false)} /><View style={[styles.sheet, styles.powerInputSheet]}><View style={styles.sheetHandle} /><View style={styles.sheetHeader}><View><Text style={styles.sheetEyebrow}>WATT-ZIEL</Text><Text style={styles.sheetTitle}>Wert eingeben</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Werteingabe schließen" onPress={() => setShowPowerInput(false)} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable></View><Text style={styles.sheetIntro}>0 bis 2.000 W, in 5-W-Schritten.</Text><View style={styles.powerInputWrap}><TextInput autoFocus accessibilityLabel="Wattzahl eingeben" value={powerInputValue} onChangeText={(value) => setPowerInputValue(value.replace(/[^0-9]/g, ''))} onSubmitEditing={savePowerInput} keyboardType="number-pad" selectTextOnFocus style={styles.powerInput} maxLength={4} /><Text style={styles.powerInputUnit}>W</Text></View><MotionPressable accessibilityRole="button" onPress={savePowerInput} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Wert übernehmen</Text><Text style={styles.primaryButtonArrow}>→</Text></MotionPressable></View></View>
      </Modal>
    </View>
  );
}

function PowerSlider({ ftp, value, onChange, onOpenInput }: { ftp: number; value: number; onChange: (watts: number) => void; onOpenInput: (value: number) => void }) {
  const [trackWidth, setTrackWidth] = useState(280);
  const safeValue = Math.min(2000, Math.max(0, Math.round(value / 5) * 5));
  const zoneStops = [0, ftp * 0.55, ftp * 0.75, ftp * 0.9, ftp * 1.05, 2000].map((stop) => Math.min(2000, Math.max(0, stop)));
  const zones = zoneStops.slice(0, -1).map((start, index) => ({ start, end: zoneStops[index + 1], color: powerZoneColors[index], name: powerZoneNames[index] }));
  const selectedZoneIndex = zones.findIndex((zone) => safeValue <= zone.end) === -1 ? zones.length - 1 : zones.findIndex((zone) => safeValue <= zone.end);
  const selectedZone = zones[selectedZoneIndex];
  const updateFromPosition = (position: number) => {
    const ratio = Math.min(1, Math.max(0, position / trackWidth));
    onChange(Math.round((ratio * 2000) / 5) * 5);
  };
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => updateFromPosition(event.nativeEvent.locationX),
    onPanResponderMove: (event) => updateFromPosition(event.nativeEvent.locationX),
  }), [trackWidth, onChange]);
  const thumbPosition = `${(safeValue / 2000) * 100}%` as `${number}%`;

  return <View style={styles.powerSlider}>
    <MotionPressable accessibilityRole="button" accessibilityLabel={`${safeValue} Watt eingeben`} accessibilityHint="Öffnet die direkte Zahleneingabe" onPress={() => onOpenInput(safeValue)} style={styles.powerSliderReadout}><View style={styles.powerSliderValueRow}><Text style={styles.powerSliderValue}>{safeValue}</Text><Text style={styles.powerSliderUnit}>W</Text></View><Text style={styles.powerSliderZoneLabel}>{selectedZone.name}</Text></MotionPressable>
    <View onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)} style={styles.powerSliderTrackWrap} {...panResponder.panHandlers} accessibilityRole="adjustable" accessibilityLabel="Zielwatt einstellen" accessibilityValue={{ min: 0, max: 2000, now: safeValue, text: `${safeValue} Watt` }}>
      <View style={styles.powerSliderTrack}>{zones.map((zone) => <View key={zone.name} style={[styles.powerSliderSegment, { backgroundColor: zone.color }]} />)}</View>
      <View pointerEvents="none" style={[styles.powerSliderThumb, { left: thumbPosition }]}><View style={styles.powerSliderThumbCore} /></View>
    </View>
    <View style={styles.powerSliderScale}><Text style={styles.powerSliderScaleText}>0 W</Text><Text style={styles.powerSliderScaleText}>1.000 W</Text><Text style={styles.powerSliderScaleText}>2.000 W</Text></View>
    <Text style={styles.powerSliderFooter}>FTP {ftp} W · in 5-W-Schritten</Text>
  </View>;
}
