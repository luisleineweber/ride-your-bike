import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import type { TrainerMetrics } from '@/domain/trainer';
import { loadUserSettings, saveUserSettings, type UserSettings } from '@/profile/user-settings';
import { MockTrainer } from '@/trainers/mock-trainer';
import { BottomNav, type Tab } from '@/ui/BottomNav';
import { BikeGlyph } from '@/ui/BikeGlyphs';
import { styles } from '@/ui/app-styles';
import { MotionPressable } from '@/ui/MotionPressable';
import { DeviceManagerScreen } from '@/features/devices/DeviceManagerScreen';
import { HistoryScreen } from '@/features/history/HistoryScreen';
import { HomeScreen } from '@/features/home/HomeScreen';
import { MoreScreen } from '@/features/settings/SettingsScreen';
import { IntervalSelectionScreen, WorkoutCatalogTabs, type WorkoutCategory } from '@/features/workouts/WorkoutCatalogScreen';
const mockTrainer = new MockTrainer();

type PlannedInterval = { id: string; name: string; watts: number; minutes: number };

const initialIntervals: PlannedInterval[] = [
  { id: 'warmup', name: 'Warm-up', watts: 120, minutes: 5 },
  { id: 'steady', name: 'Grundlage', watts: 165, minutes: 8 },
  { id: 'tempo', name: 'Tempo', watts: 205, minutes: 6 },
  { id: 'recovery', name: 'Erholung', watts: 110, minutes: 3 },
  { id: 'finish', name: 'Finish', watts: 220, minutes: 5 },
];

const powerPresets = [120, 140, 160, 180, 200, 220, 240, 260];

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
  const [showPlan, setShowPlan] = useState(false);
  const [selectedWorkoutCategory, setSelectedWorkoutCategory] = useState<WorkoutCategory | null>(null);
  const plannedIntervals = initialIntervals;
  const [draftWatts, setDraftWatts] = useState(180);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => loadUserSettings());
  const [appleHealthConnected, setAppleHealthConnected] = useState(false);
  const [stravaConnected, setStravaConnected] = useState(false);

  useEffect(() => {
    saveUserSettings(userSettings);
  }, [userSettings]);

  const updateUserSettings = (updates: Partial<UserSettings>) => {
    setUserSettings((current) => ({ ...current, ...updates }));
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

  const updateTarget = (delta: number) => {
    setTargetWatts((value) => Math.min(500, Math.max(50, value + delta)));
  };

  const toggleTrainer = async () => {
    if (trainerConnected) {
      await mockTrainer.disconnect();
    } else {
      await mockTrainer.connect();
    }
    setTrainerConnected((value) => !value);
  };

  const openPlan = () => {
    setDraftWatts(targetWatts);
    setShowPlan(true);
  };

  const savePlan = () => {
    setTargetWatts(draftWatts);
    setShowPlan(false);
  };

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
          onTargetChange={updateTarget}
          trainerConnected={trainerConnected}
          heartRateConnected={heartRateConnected}
        />
      )}
      {activeTab === 'workouts' && (selectedWorkoutCategory ? <IntervalSelectionScreen category={selectedWorkoutCategory} onBack={() => setSelectedWorkoutCategory(null)} /> : <WorkoutCatalogTabs onOpenPlan={openPlan} onOpenCategory={setSelectedWorkoutCategory} maxHeartRate={userSettings.maxHeartRate} onMaxHeartRateChange={(maxHeartRate) => updateUserSettings({ maxHeartRate })} heartRateConnected={heartRateConnected} />)}
      {activeTab === 'history' && <HistoryScreen />}
      {activeTab === 'more' && <MoreScreen settings={userSettings} onSettingsChange={updateUserSettings} onOpenDevices={() => setShowDevices(true)} appleHealthConnected={appleHealthConnected} stravaConnected={stravaConnected} onToggleAppleHealth={() => setAppleHealthConnected((value) => !value)} onToggleStrava={() => setStravaConnected((value) => !value)} />}
    </>
  );

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {activeTab === 'home' ? (
        isWide ? <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, styles.homeScrollContent, styles.wideContent]} showsVerticalScrollIndicator={false}>{pageContent}</ScrollView> : <View style={[styles.content, styles.homeContent, isCompact && styles.homeContentCompact]}>{pageContent}</View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, isWide && styles.wideContent]} showsVerticalScrollIndicator={false}>
          {pageContent}
        </ScrollView>
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <Modal visible={showDevices} animationType="slide" onRequestClose={() => setShowDevices(false)}>
        <DeviceManagerScreen trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} onToggleTrainer={toggleTrainer} onToggleHeartRate={() => setHeartRateConnected((value) => !value)} onClose={() => setShowDevices(false)} />
      </Modal>

      <Modal visible={showPlan} transparent animationType="slide" onRequestClose={() => setShowPlan(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismissArea} onPress={() => setShowPlan(false)} />
          <View style={[styles.sheet, styles.planSheet]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View><Text style={styles.sheetEyebrow}>LEISTUNG WÄHLEN</Text><Text style={styles.sheetTitle}>Watt-Ziel setzen</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Wattplanung schließen" onPress={() => setShowPlan(false)} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
            </View>
            <Text style={styles.sheetIntro}>Wähle eine Leistungsstufe für deine nächste Runde.</Text>
            <View style={styles.easyChoiceWrap}>
              <MotionPressable accessibilityRole="button" accessibilityState={{ selected: draftWatts === 100 }} accessibilityLabel="Easy, 100 Watt wählen" onPress={() => setDraftWatts(100)} style={[styles.easyChoice, draftWatts === 100 && styles.easyChoiceSelected]}>
                <View style={styles.easyBikeWrap}><View style={styles.easyBikeScale}><BikeGlyph /></View></View>
                <View style={styles.easyChoiceCopy}><Text style={styles.easyChoiceTitle}>Easy</Text><Text style={styles.easyChoiceSubtitle}>Locker einsteigen</Text></View>
                <Text style={styles.easyChoiceWatts}>100 W</Text>
              </MotionPressable>
            </View>
            <Text style={styles.powerSectionLabel}>LEISTUNGSSTUFEN</Text>
            <View style={styles.powerGrid}>{powerPresets.map((watts) => <MotionPressable key={watts} accessibilityRole="button" accessibilityState={{ selected: draftWatts === watts }} accessibilityLabel={`${watts} Watt wählen`} onPress={() => setDraftWatts(watts)} style={[styles.powerChoice, draftWatts === watts && styles.powerChoiceSelected]}><Text style={[styles.powerChoiceValue, draftWatts === watts && styles.powerChoiceValueSelected]}>{watts}</Text><Text style={[styles.powerChoiceUnit, draftWatts === watts && styles.powerChoiceUnitSelected]}>W</Text></MotionPressable>)}</View>
            <MotionPressable accessibilityRole="button" onPress={savePlan} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Ziel übernehmen</Text><Text style={styles.primaryButtonArrow}>→</Text></MotionPressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
