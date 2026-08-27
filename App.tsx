import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, PanResponder, Platform, Pressable, ScrollView, Share, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { clearStoredCompletedRides, getCompletedRides, loadStoredCompletedRides, saveCompletedRide, type CompletedRide, type RideSample } from '@/domain/history';
import type { TrainerMetrics } from '@/domain/trainer';
import { clampNumber, defaultUserSettings, loadUserSettings, percentToWatts, saveUserSettings, type UserSettings } from '@/profile/user-settings';
import { WebBluetoothManager } from '@/trainers/web-bluetooth-manager';
import { BottomNav, type Tab } from '@/ui/BottomNav';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';
import { MotionPressable } from '@/ui/MotionPressable';
import { DeviceManagerScreen } from '@/features/devices/DeviceManagerScreen';
import { HistoryScreen } from '@/features/history/HistoryScreen';
import { HomeScreen } from '@/features/home/HomeScreen';
import { MoreScreen, type IntegrationStatus } from '@/features/settings/SettingsScreen';
import { ActiveRideScreen, type RideFinishResult } from '@/features/ride/ActiveRideScreen';
import { RoutePickerScreen } from '@/features/routes/RoutePickerScreen';
import { createRouteSegments, getRouteTemplate } from '@/features/routes/route-picker-data';
import { createWorkoutSegments, getCatalogWorkout, IntervalSelectionScreen, WorkoutCatalogTabs, WorkoutDetailScreen, WorkoutSearchScreen, WorkoutStartButton, type WorkoutCategory, type WorkoutCollection, type WorkoutStartState } from '@/features/workouts/WorkoutCatalogScreen';
import { buildStravaAuthorizationUrl, clearStravaToken, consumeStravaState, createStravaState, exchangeStravaCode, getStravaClientId, loadStravaToken, saveStravaToken } from '@/integrations/strava';

type ActiveRide = { kind: 'workout' | 'route' | 'free'; title: string; segments: ReturnType<typeof createWorkoutSegments>; startedAt: string };

const powerZoneColors = [colors.muted, colors.blue, colors.green, colors.accent, colors.red] as const;
const powerZoneNames = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'High intensity'] as const;

export default function App() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= 820;
  const isDesktop = Platform.OS === 'web' && width >= 1024;
  const isCompact = height < 900;
  const webBluetooth = useMemo(() => Platform.OS === 'web' ? new WebBluetoothManager() : null, []);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [targetWatts, setTargetWatts] = useState(180);
  const [metrics, setMetrics] = useState<TrainerMetrics>({ power: 0, cadence: 0, speed: 0 });
  const [trainerConnected, setTrainerConnected] = useState(false);
  const [heartRateConnected, setHeartRateConnected] = useState(false);
  const [trainerControlSupported, setTrainerControlSupported] = useState(false);
  const [showDevices, setShowDevices] = useState(false);
  const [showWorkoutSearch, setShowWorkoutSearch] = useState(false);
  const [showRoutePicker, setShowRoutePicker] = useState(false);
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
  const [draftWatts, setDraftWatts] = useState(180);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => loadUserSettings());
  const [ftpDraft, setFtpDraft] = useState(String(userSettings.ftp));
  const [appleHealthStatus, setAppleHealthStatus] = useState<IntegrationStatus>('disconnected');
  const [stravaStatus, setStravaStatus] = useState<IntegrationStatus>(() => loadStravaToken() ? 'connected' : 'disconnected');
  const [stravaError, setStravaError] = useState<string>();
  const [historyRides, setHistoryRides] = useState<CompletedRide[]>(() => getCompletedRides(loadStoredCompletedRides()));
  const setTrainerTargetPower = useCallback((watts: number) => webBluetooth
    ? webBluetooth.setTargetPower(watts)
    : Promise.reject(new Error('Geräteverbindungen sind auf diesem Gerät nicht verfügbar.')), [webBluetooth]);

  useEffect(() => {
    saveUserSettings(userSettings);
  }, [userSettings]);

  const updateUserSettings = (updates: Partial<UserSettings>) => {
    setUserSettings((current) => ({
      ...current,
      ...updates,
      ftp: updates.ftp === undefined ? current.ftp : clampNumber(updates.ftp, 50, 500, current.ftp),
      maxHeartRate: updates.maxHeartRate === undefined ? current.maxHeartRate : clampNumber(updates.maxHeartRate, 100, 240, current.maxHeartRate),
    }));
  };

  const startStravaConnection = () => {
    if (stravaStatus === 'connecting') return;
    if (stravaStatus === 'connected') {
      clearStravaToken();
      setStravaStatus('disconnected');
      setStravaError(undefined);
      return;
    }
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setStravaStatus('error');
      setStravaError('Strava OAuth ist in dieser Web-Version verfügbar.');
      return;
    }
    const clientId = getStravaClientId();
    if (!clientId) {
      setStravaStatus('error');
      setStravaError('Setze EXPO_PUBLIC_STRAVA_CLIENT_ID, bevor du Strava verbindest.');
      return;
    }
    setStravaError(undefined);
    setStravaStatus('connecting');
    window.location.assign(buildStravaAuthorizationUrl(clientId, createStravaState()));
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
          clearStravaToken();
          setStravaStatus('disconnected');
          setStravaError(undefined);
          clearStoredCompletedRides();
          setHistoryRides([]);
        },
      },
    ]);
  };

  useEffect(() => {
    if (webBluetooth) {
      const unsubscribeMetrics = webBluetooth.onMetrics(setMetrics);
      const unsubscribeConnection = webBluetooth.onConnection(({ trainerConnected: connectedTrainer, heartRateConnected: connectedHeartRate, trainerControlSupported: supportsControl }) => {
        setTrainerConnected(connectedTrainer);
        setHeartRateConnected(connectedHeartRate);
        setTrainerControlSupported(supportsControl);
      });
      return () => {
        unsubscribeMetrics();
        unsubscribeConnection();
        webBluetooth.dispose();
      };
    }
    return undefined;
  }, [webBluetooth]);

  useEffect(() => {
    if (trainerConnected) void setTrainerTargetPower(targetWatts).catch(() => undefined);
  }, [targetWatts, trainerConnected, setTrainerTargetPower]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const error = params.get('error');
    if (!code && !error) return;
    const expectedState = consumeStravaState();
    if (error) {
      setStravaStatus('error');
      setStravaError('Die Strava-Anmeldung wurde abgebrochen.');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    if (!code || !expectedState || expectedState !== params.get('state')) {
      setStravaStatus('error');
      setStravaError('Die Strava-Anmeldung ist ungültig. Starte sie erneut.');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    setStravaStatus('connecting');
    void exchangeStravaCode(code).then((token) => {
      saveStravaToken(token);
      setStravaStatus('connected');
      setStravaError(undefined);
      window.history.replaceState({}, '', window.location.pathname);
    }).catch((caughtError) => {
      setStravaStatus('error');
      setStravaError(caughtError instanceof Error ? caughtError.message : 'Strava konnte die Anmeldung nicht abschließen.');
      window.history.replaceState({}, '', window.location.pathname);
    });
  }, []);

  useEffect(() => {
    setWorkoutStartState('ready');
    setWorkoutStartError(undefined);
  }, [selectedWorkoutId]);

  const updateTarget = (delta: number) => {
    setTargetWatts((value) => Math.min(2000, Math.max(0, value + delta)));
  };

  const toggleTrainer = async () => {
    if (!webBluetooth) throw new Error('Geräteverbindungen sind auf diesem Gerät nicht verfügbar.');
    if (trainerConnected) {
      await webBluetooth.disconnectTrainer();
    } else {
      await webBluetooth.connectTrainer();
    }
  };

  const connectTrainer = useCallback(async () => {
    if (!webBluetooth) throw new Error('Geräteverbindungen sind auf diesem Gerät nicht verfügbar.');
    if (!trainerConnected) {
      await webBluetooth.connectTrainer();
    }
  }, [trainerConnected, webBluetooth]);

  const connectHeartRate = useCallback(async () => {
    if (!webBluetooth) throw new Error('Geräteverbindungen sind auf diesem Gerät nicht verfügbar.');
    if (!heartRateConnected) {
      await webBluetooth.connectHeartRate();
    }
  }, [heartRateConnected, webBluetooth]);

  const toggleHeartRate = useCallback(async () => {
    if (!heartRateConnected) return connectHeartRate();
    if (webBluetooth) await webBluetooth.disconnectHeartRate();
    else setHeartRateConnected(false);
  }, [connectHeartRate, heartRateConnected, webBluetooth]);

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
        segments: [{ id: 'free-ride', type: 'Steady', seconds: 60 * 60, targetWatts: watts, startWatts: watts, endWatts: watts }],
        startedAt: new Date().toISOString(),
      });
      setActiveTab('player');
    }
    setEditingPlanTitle(null);
    setShowPlan(false);
  };

  const openWorkout = (workoutId: string) => {
    setShowWorkoutSearch(false);
    setShowRoutePicker(false);
    setRecentWorkoutIds((current) => [workoutId, ...current.filter((id) => id !== workoutId)].slice(0, 5));
    setSelectedWorkoutId(workoutId);
  };

  const toggleFavoriteWorkout = (workoutId: string) => {
    setFavoriteWorkoutIds((current) => current.includes(workoutId) ? current.filter((id) => id !== workoutId) : [...current, workoutId]);
  };

  const openWorkoutCollection = (collection: 'structured' | 'heartRate') => {
    setShowWorkoutSearch(false);
    setShowRoutePicker(false);
    setWorkoutCollection(collection);
    setSelectedWorkoutCategory(null);
    setSelectedWorkoutId(null);
    setActiveTab('workouts');
  };

  const openRoutePicker = () => {
    setShowWorkoutSearch(false);
    setShowRoutePicker(true);
    setWorkoutStartState('ready');
    setWorkoutStartError(undefined);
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
      const segments = createWorkoutSegments(workout, userSettings.ftp);
      await setTrainerTargetPower(segments[0]?.startWatts ?? targetWatts);
      setActiveRide({ kind: 'workout', title: workout.title, segments, startedAt: new Date().toISOString() });
      setActiveTab('player');
      setWorkoutStartState('ready');
    } catch {
      setWorkoutStartState('error');
      setWorkoutStartError('Der Trainer konnte nicht vorbereitet werden.');
    }
  };

  const startRoute = async (routeId: string) => {
    if (!trainerConnected || !heartRateConnected || !trainerControlSupported) return;
    setWorkoutStartError(undefined);
    setWorkoutStartState('loading');
    try {
      const route = getRouteTemplate(routeId);
      if (!route) throw new Error('Route nicht gefunden.');
      const segments = createRouteSegments(route, userSettings.ftp);
      await setTrainerTargetPower(segments[0]?.startWatts ?? Math.round((userSettings.ftp * 0.7) / 5) * 5);
      setActiveRide({
        kind: 'route',
        title: route.name,
        segments,
        startedAt: new Date().toISOString(),
      });
      setShowRoutePicker(false);
      setActiveTab('player');
      setWorkoutStartState('ready');
    } catch {
      setWorkoutStartState('error');
      setWorkoutStartError('Die Route konnte nicht gestartet werden.');
    }
  };

  const finishRide = (result: RideFinishResult) => {
    const save = () => {
      if (result.completed && activeRide) {
        const baseSample = result.samples[0] ?? { elapsedSeconds: 0, power: metrics.power, heartRate: metrics.heartRate ?? 0, cadence: metrics.cadence, speed: metrics.speed };
        const samples = result.samples.length >= 3 ? result.samples : [
          baseSample,
          { ...baseSample, elapsedSeconds: Math.max(0, result.elapsedSeconds - 1) },
          { ...baseSample, elapsedSeconds: result.elapsedSeconds },
        ];
        const average = (values: number[]) => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
        const averagePower = average(samples.map((sample) => sample.power));
        const averageHeartRate = average(samples.map((sample) => sample.heartRate).filter((value) => value > 0));
        const ride: CompletedRide = {
          id: `ride-${Date.now()}`,
          title: activeRide.title,
          subtitle: activeRide.kind === 'workout' ? 'Intervalle' : activeRide.kind === 'route' ? 'Route' : 'Endurance',
          startedAt: result.startedAt,
          durationSeconds: result.elapsedSeconds,
          distanceKm: Number((samples.reduce((sum, sample) => sum + sample.speed, 0) / samples.length * result.elapsedSeconds / 3600).toFixed(1)),
          averagePower,
          normalizedPower: averagePower,
          maxPower: Math.max(...samples.map((sample) => sample.power), 0),
          averageHeartRate,
          maxHeartRate: Math.max(...samples.map((sample) => sample.heartRate), 0),
          averageCadence: average(samples.map((sample) => sample.cadence)),
          calories: Math.round(averagePower * result.elapsedSeconds / 3600 * 0.9),
          status: 'completed',
          samples,
          intervals: activeRide.segments.map((segment) => ({
            id: segment.id,
            name: segment.type,
            type: segment.type === 'Recovery' || segment.type === 'Cool-down' || segment.type === 'Ramp-down' ? 'recovery' : segment.type === 'Ramp-up' || segment.type === 'Sprint' ? 'interval' : segment.type === 'Warm-up' ? 'warmup' : 'steady',
            durationSeconds: segment.seconds,
            averagePower: segment.targetWatts,
          })),
        };
        saveCompletedRide(ride);
        setHistoryRides((rides) => [ride, ...rides]);
      }
      setActiveRide(null);
      setActiveTab('history');
    };

    if (result.completed) {
      save();
      return;
    }
    Alert.alert('Fahrt beenden?', 'Die aktuelle Fahrt wird beendet und als unvollständig verworfen.', [
      { text: 'Weiterfahren', style: 'cancel' },
      { text: 'Beenden', style: 'destructive', onPress: save },
    ]);
  };

  const workoutStartStatus: WorkoutStartState = !trainerConnected || !heartRateConnected
    ? 'missing-connection'
    : !trainerControlSupported
      ? 'unsupported-control'
      : workoutStartState;
  const isWorkoutDetail = activeTab === 'workouts' && Boolean(selectedWorkoutId) && !showRoutePicker && !activeRide;

  const pageContent = (
    <>
      {activeTab === 'home' && (
        <HomeScreen
          isWide={isWide}
          isDesktop={isDesktop}
          isCompact={isCompact}
          metrics={metrics}
          targetWatts={targetWatts}
          onOpenDevices={() => setShowDevices(true)}
          onOpenPlan={openPlan}
          onOpenPowerInput={(value) => openPowerInput(value)}
          onTargetChange={updateTarget}
          onOpenWorkoutCollection={openWorkoutCollection}
          trainerConnected={trainerConnected}
          heartRateConnected={heartRateConnected}
        />
      )}
      {activeTab === 'workouts' && (showRoutePicker ? <RoutePickerScreen onBack={() => setShowRoutePicker(false)} onStartRoute={(routeId) => void startRoute(routeId)} startState={workoutStartStatus} startError={workoutStartError} /> : selectedWorkoutId ? <WorkoutDetailScreen workoutId={selectedWorkoutId} onBack={() => setSelectedWorkoutId(null)} onOpenDevices={() => setShowDevices(true)} ftp={userSettings.ftp} trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} trainerControlSupported={trainerControlSupported} startState={workoutStartStatus} startError={workoutStartError} onStartWorkout={() => void startWorkout(selectedWorkoutId)} showStartAction={false} isFavorite={favoriteWorkoutIds.includes(selectedWorkoutId)} onToggleFavorite={() => toggleFavoriteWorkout(selectedWorkoutId)} /> : selectedWorkoutCategory ? <IntervalSelectionScreen category={selectedWorkoutCategory} onBack={() => setSelectedWorkoutCategory(null)} onOpenWorkout={openWorkout} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} /> : showWorkoutSearch ? <WorkoutSearchScreen onBack={() => setShowWorkoutSearch(false)} onOpenWorkout={openWorkout} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} /> : <WorkoutCatalogTabs initialCollection={workoutCollection} onOpenCategory={setSelectedWorkoutCategory} onOpenWorkout={openWorkout} onOpenSearch={() => setShowWorkoutSearch(true)} onOpenRoutePicker={openRoutePicker} favoriteWorkoutIds={favoriteWorkoutIds} onToggleFavorite={toggleFavoriteWorkout} recentWorkoutIds={recentWorkoutIds} maxHeartRate={userSettings.maxHeartRate} onMaxHeartRateChange={(maxHeartRate) => updateUserSettings({ maxHeartRate })} heartRateConnected={heartRateConnected} />)}
      {activeTab === 'player' && activeRide ? <ActiveRideScreen title={activeRide.title} segments={activeRide.segments} metrics={metrics} trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} trainerControlSupported={trainerControlSupported} onSetTargetPower={setTrainerTargetPower} onReconnect={connectTrainer} onFinish={finishRide} /> : null}
      {activeTab === 'history' && <HistoryScreen rides={historyRides} />}
      {activeTab === 'more' && <MoreScreen settings={userSettings} onSettingsChange={updateUserSettings} onOpenDevices={() => setShowDevices(true)} appleHealthStatus={appleHealthStatus} stravaStatus={stravaStatus} stravaError={stravaError} onAppleHealthAction={() => Alert.alert('Apple Health', 'Apple Health ist nur in der nativen App verfügbar.')} onStravaAction={startStravaConnection} onOpenHelp={() => Alert.alert('Hilfe & Support', 'Verbinde zuerst deine Geräte. FTP und maximale Herzfrequenz steuern die Zonen und Workout-Ziele.')} onOpenPrivacy={() => Alert.alert('Datenschutz', 'Einstellungen werden lokal auf diesem Gerät gespeichert. Daten werden nur über eine von dir aktivierte Verbindung exportiert.')} onExportData={() => void exportPersonalData()} onResetPersonalData={resetPersonalData} />}
    </>
  );

  const pageLayout = isWorkoutDetail ? (
    <View style={styles.detailLayout}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, styles.detailScrollContent, isWide && styles.wideContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>{pageContent}</ScrollView>
      <View style={[styles.workoutStartDock, isDesktop && styles.desktopWorkoutStartDock]}><WorkoutStartButton workoutTitle="Workout" state={workoutStartStatus} errorMessage={workoutStartError} onPress={() => { if (workoutStartStatus === 'missing-connection') { setShowDevices(true); return; } if (selectedWorkoutId) void startWorkout(selectedWorkoutId); }} /></View>
    </View>
  ) : activeTab === 'home' ? (
    isDesktop ? <View style={[styles.content, styles.desktopHomeContent]}>{pageContent}</View> : isWide ? <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, styles.homeScrollContent, styles.wideContent]} showsVerticalScrollIndicator={false}>{pageContent}</ScrollView> : <View style={[styles.content, styles.homeContent, isCompact && styles.homeContentCompact]}>{pageContent}</View>
  ) : activeTab === 'workouts' ? (
      <View style={[styles.content, styles.workoutListContent, isWide && styles.wideContent, isDesktop && styles.desktopContent]}>{pageContent}</View>
  ) : (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, isWide && styles.wideContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
      {pageContent}
    </ScrollView>
  );

  const navigation = <BottomNav variant={isDesktop ? 'sidebar' : 'bottom'} hidden={Boolean(activeRide)} activeTab={activeTab} onChange={(tab) => { setActiveTab(tab); if (tab !== 'workouts') { setShowWorkoutSearch(false); setShowRoutePicker(false); } }} />;

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {isDesktop ? (
        <View style={styles.desktopShell}>
          <View style={styles.desktopSidebar}>
            <View style={styles.desktopBrand} accessibilityRole="header">
              <Text style={styles.desktopBrandLine}>RIDE</Text>
              <Text style={styles.desktopBrandAccent}>YOUR BIKE</Text>
            </View>
            {navigation}
          </View>
          <View style={styles.desktopMain}>{pageLayout}</View>
        </View>
      ) : <>{pageLayout}{navigation}</>}

      <Modal visible={showDevices} animationType="slide" onRequestClose={() => setShowDevices(false)}>
        <DeviceManagerScreen trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} trainerControlSupported={trainerControlSupported} onToggleTrainer={toggleTrainer} onToggleHeartRate={toggleHeartRate} onConnectTrainer={connectTrainer} onConnectHeartRate={connectHeartRate} onClose={() => setShowDevices(false)} />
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
