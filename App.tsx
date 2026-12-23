import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';

import { ACTIVE_KEY, MIN_RIDE_SECONDS, toRide } from '@/domain/history';
import { rideSeconds, type RidePlan } from '@/domain/ride-engine';
import { DevicesSheet } from '@/features/devices/DevicesSheet';
import { HistoryScreen } from '@/features/history/HistoryScreen';
import { RideDetail } from '@/features/history/RideDetail';
import { HomeScreen } from '@/features/home/HomeScreen';
import { RouteDetail, WorkoutDetail } from '@/features/library/DetailScreens';
import { LibraryScreen, type LibraryTab } from '@/features/library/LibraryScreen';
import { RideScreen } from '@/features/ride/RideScreen';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { AppContext, useDevices } from '@/state/app-context';
import { isStorageBlocked, setAside } from '@/state/stored-data';
import { useAppData } from '@/state/use-app-data';
import { useRide } from '@/state/use-ride';
import { useRouter } from '@/state/use-router';
import { useStrava } from '@/state/use-strava';
import { colors } from '@/theme/colors';
import { DeviceManager } from '@/trainers/device-manager';
import { DialogProvider, useDialog } from '@/ui/Dialog';
import { Button, Notice } from '@/ui/kit';
import { layout, useIsWide } from '@/ui/layout';
import { Navigation } from '@/ui/Navigation';

export default function App() {
  return <DialogProvider><Main /></DialogProvider>;
}

function Main() {
  const [devices] = useState(() => new DeviceManager());
  const data = useAppData();
  const strava = useStrava();
  const session = useRide(devices, { sounds: data.settings.sounds });
  const { location, navigate, back } = useRouter();
  const showDialog = useDialog();
  const isWide = useIsWide();
  const [showDevices, setShowDevices] = useState(false);
  const [isSaveFailed, setIsSaveFailed] = useState(false);
  const { ride, start, close, restore } = session;
  const { settings, addRide } = data;

  useEffect(() => {
    if (isStorageBlocked()) return;
    try {
      restore();
    } catch (error) {
      console.error('Die unterbrochene Fahrt ist nicht lesbar', error);
      showDialog({ title: 'Fahrt nicht wiederhergestellt', message: `Eine unterbrochene Fahrt war gespeichert, ihre Daten sind aber beschädigt. Die Rohdaten liegen im Browser-Speicher unter „${setAside(ACTIVE_KEY)}“.` });
    }
  }, [restore, showDialog]);

  const startRide = useCallback((plan: RidePlan, manualWatts?: number) => {
    start(plan, { ftp: settings.ftp, maxHeartRate: settings.maxHeartRate, weightKg: settings.weightKg }, manualWatts);
  }, [settings, start]);

  const finish = useCallback(() => {
    setIsSaveFailed(false);
    close();
  }, [close]);

  const save = useCallback(() => {
    if (!ride) return;
    if (rideSeconds(ride) < MIN_RIDE_SECONDS) {
      showDialog({ title: 'Nicht gespeichert', message: 'Die Fahrt war kürzer als eine Minute.' });
    } else {
      const result = toRide(ride);
      try {
        addRide(result);
      } catch (error) {
        // The ride stays open with its backup until it is stored or the rider discards it.
        console.error('Die Fahrt konnte nicht gespeichert werden', error);
        setIsSaveFailed(true);
        return;
      }
      navigate('history', result.id);
    }
    finish();
  }, [addRide, finish, navigate, ride, showDialog]);

  const isFinished = ride?.status === 'finished';
  useEffect(() => {
    if (isFinished && !isSaveFailed) save();
  }, [isFinished, isSaveFailed, save]);

  const context = useMemo(() => ({ data, devices, navigate, back, startRide, openDevices: () => setShowDevices(true) }), [back, data, devices, navigate, startRide]);
  const { screen, id } = location;
  const isDetail = screen === 'workout' || screen === 'route';
  const isLibrary = isDetail || screen === 'workouts' || screen === 'routes' || screen === 'heart-rate';

  return <AppContext.Provider value={context}>
    <SafeAreaView style={app.root}>
      <StatusBar style="dark" />
      {ride ? <RideScreen ride={ride} session={session} isSaveFailed={isSaveFailed} onSave={save} onDiscard={finish} /> : null}
      <View style={[layout.fill, isWide ? app.wide : app.narrow, ride && app.hidden]}>
        <View style={layout.fill}>
          {ride ? null : <TrainerProblem />}
          {data.problems.map((problem) => <View key={problem} style={app.problem}><Notice tone="error" action={<Button label="Verstanden" variant="quiet" onPress={data.dismissProblems} />}>{problem}</Notice></View>)}
          {screen === 'home' ? <HomeScreen /> : null}
          {isLibrary ? <Library screen={screen} isHidden={isDetail} /> : null}
          {screen === 'workout' ? <WorkoutDetail id={id ?? ''} /> : null}
          {screen === 'route' ? <RouteDetail id={id ?? ''} /> : null}
          {screen === 'history' ? (id ? <RideDetail id={id} /> : <HistoryScreen />) : null}
          {screen === 'settings' ? <SettingsScreen strava={strava} /> : null}
        </View>
        <Navigation current={screen} isWide={isWide} onNavigate={navigate} />
      </View>
      <DevicesSheet visible={showDevices} onClose={() => setShowDevices(false)} />
    </SafeAreaView>
  </AppContext.Provider>;
}

/** A trainer that ignores the release after a ride would stay hard to pedal. */
function TrainerProblem() {
  const { controlError } = useDevices().trainer;
  return controlError ? <View style={app.problem}><Notice tone="error">{controlError}</Notice></View> : null;
}

/** Stays mounted below a detail screen, so filters and scroll position survive. */
function Library({ screen, isHidden }: { screen: string; isHidden: boolean }) {
  const [tab, setTab] = useState<LibraryTab>(screen === 'route' ? 'routes' : 'workouts');
  const current = screen === 'workout' || screen === 'route' ? tab : screen as LibraryTab;
  useEffect(() => setTab(current), [current]);
  return <View style={[layout.fill, isHidden && app.hidden]}><LibraryScreen tab={current} /></View>;
}

const app = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  narrow: { flexDirection: 'column' },
  wide: { flexDirection: 'row-reverse' },
  hidden: { display: 'none' },
  problem: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12 },
});
