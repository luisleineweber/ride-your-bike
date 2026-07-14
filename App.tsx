import { StatusBar } from 'expo-status-bar';
import { createElement, useEffect, useState, type ElementType } from 'react';
import {
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import type { TrainerMetrics } from '@/domain/trainer';
import { MockTrainer } from '@/trainers/mock-trainer';
import { colors } from '@/theme/colors';

const mockTrainer = new MockTrainer();

type Tab = 'home' | 'workouts' | 'history' | 'more';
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
  const isWide = width >= 720;
  const isCompact = height < 900;
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [targetWatts, setTargetWatts] = useState(180);
  const [metrics, setMetrics] = useState<TrainerMetrics>({ power: 180, cadence: 92, speed: 28.6, heartRate: 148 });
  const [trainerConnected, setTrainerConnected] = useState(true);
  const [heartRateConnected, setHeartRateConnected] = useState(true);
  const [showDevices, setShowDevices] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const plannedIntervals = initialIntervals;
  const [draftWatts, setDraftWatts] = useState(180);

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
      {activeTab === 'workouts' && <WorkoutCatalog onOpenPlan={openPlan} />}
      {activeTab === 'history' && <HistoryScreen />}
      {activeTab === 'more' && <MoreScreen onOpenDevices={() => setShowDevices(true)} />}
    </>
  );

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {activeTab === 'home' ? (
        <View style={[styles.content, styles.homeContent, isCompact && styles.homeContentCompact, isWide && styles.wideContent]}>{pageContent}</View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, isWide && styles.wideContent]} showsVerticalScrollIndicator={false}>
          {pageContent}
        </ScrollView>
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <Modal visible={showDevices} transparent animationType="slide" onRequestClose={() => setShowDevices(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismissArea} onPress={() => setShowDevices(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View><Text style={styles.sheetEyebrow}>VERBINDUNGEN</Text><Text style={styles.sheetTitle}>Deine Geräte</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Geräteauswahl schließen" onPress={() => setShowDevices(false)} style={styles.closeButton}><Text style={styles.closeButtonText}>×</Text></Pressable>
            </View>
            <Text style={styles.sheetIntro}>Verbinde Trainer und Herzfrequenzsensoren für synchronisierte Live-Werte.</Text>
            <DeviceRow icon="⌁" title="Indoor-Trainer" subtitle="Wahoo KICKR CORE" connected={trainerConnected} onPress={toggleTrainer} />
            <DeviceRow icon="♥" title="Herzfrequenzband" subtitle="Polar H10" connected={heartRateConnected} onPress={() => setHeartRateConnected((value) => !value)} heart />
            <View style={styles.connectionHint}><View style={styles.connectionHintDot} /><Text style={styles.connectionHintText}>{trainerConnected && heartRateConnected ? 'Alle Geräte sind bereit' : 'Tippe auf ein Gerät, um es zu verbinden'}</Text></View>
          </View>
        </View>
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
              <Pressable accessibilityRole="button" accessibilityState={{ selected: draftWatts === 100 }} accessibilityLabel="Easy, 100 Watt wählen" onPress={() => setDraftWatts(100)} style={[styles.easyChoice, draftWatts === 100 && styles.easyChoiceSelected]}>
                <View style={styles.easyBikeWrap}><View style={styles.easyBikeScale}><BikeGlyph /></View></View>
                <View style={styles.easyChoiceCopy}><Text style={styles.easyChoiceTitle}>Easy</Text><Text style={styles.easyChoiceSubtitle}>Locker einsteigen</Text></View>
                <Text style={styles.easyChoiceWatts}>100 W</Text>
              </Pressable>
            </View>
            <Text style={styles.powerSectionLabel}>LEISTUNGSSTUFEN</Text>
            <View style={styles.powerGrid}>{powerPresets.map((watts) => <Pressable key={watts} accessibilityRole="button" accessibilityState={{ selected: draftWatts === watts }} accessibilityLabel={`${watts} Watt wählen`} onPress={() => setDraftWatts(watts)} style={[styles.powerChoice, draftWatts === watts && styles.powerChoiceSelected]}><Text style={[styles.powerChoiceValue, draftWatts === watts && styles.powerChoiceValueSelected]}>{watts}</Text><Text style={[styles.powerChoiceUnit, draftWatts === watts && styles.powerChoiceUnitSelected]}>W</Text></Pressable>)}</View>
            <Pressable accessibilityRole="button" onPress={savePlan} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Ziel übernehmen</Text><Text style={styles.primaryButtonArrow}>→</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function HomeScreen({ isWide, isCompact, metrics, targetWatts, onOpenDevices, onOpenPlan, onTargetChange, trainerConnected, heartRateConnected }: { isWide: boolean; isCompact: boolean; metrics: TrainerMetrics; targetWatts: number; plannedIntervals: PlannedInterval[]; onOpenDevices: () => void; onOpenPlan: () => void; onTargetChange: (delta: number) => void; trainerConnected: boolean; heartRateConnected: boolean }) {
  return <>
    <View style={styles.topIntro}>
      <View style={styles.headerRow}>
        <View style={styles.wordmark}><Text style={styles.wordmarkLine}>RIDE <Text style={styles.wordmarkAccent}>YOUR BIKE</Text></Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Geräte öffnen" onPress={onOpenDevices} style={styles.bikeButton}><ConnectionBikeGlyph compact /><View style={[styles.connectionDot, (!trainerConnected || !heartRateConnected) && styles.connectionDotWarning]} /><Text style={styles.bikeButtonLabel}>{trainerConnected && heartRateConnected ? 'Verbunden' : 'Verbinden'}</Text></Pressable>
      </View>
      <View style={styles.welcomeRow}><View style={styles.welcomeCopy}><Text style={styles.greeting}>Guten Abend, Luis</Text><Text style={styles.pageTitle}>Bereit für die Runde?</Text></View></View>
    </View>

    <View style={[styles.targetCard, isCompact && styles.targetCardCompact]}>
      <View style={[styles.targetPanel, isCompact && styles.targetPanelCompact]}>
        <View pointerEvents="none" style={styles.targetPanelStructure}><View style={styles.targetStructureRing} /><View style={styles.targetStructureLineTop} /><View style={styles.targetStructureLineBottom} /><View style={styles.targetStructureRail} /></View>
        <View style={styles.sectionLabelRow}><Text style={styles.sectionLabel}>AKTUELLES ZIEL</Text><Text style={styles.targetPulse}>●</Text></View>
        <Text style={[styles.targetValue, isCompact && styles.targetValueCompact]}>{targetWatts}</Text><Text style={[styles.targetUnit, isCompact && styles.targetUnitCompact]}>WATT</Text>
        <View style={[styles.targetStepper, isCompact && styles.targetStepperCompact]}><Pressable accessibilityRole="button" accessibilityLabel="Zielwatt um 5 verringern" onPress={() => onTargetChange(-5)} style={[styles.stepperButton, isCompact && styles.stepperButtonCompact]}><Text style={styles.stepperText}>−</Text></Pressable><View style={styles.stepperDivider} /><Pressable accessibilityRole="button" accessibilityLabel="Zielwatt um 5 erhöhen" onPress={() => onTargetChange(5)} style={[styles.stepperButton, isCompact && styles.stepperButtonCompact]}><Text style={styles.stepperText}>＋</Text></Pressable></View>
      </View>
      <Pressable accessibilityRole="button" onPress={onOpenPlan} style={[styles.planButton, isWide && styles.planButtonWide, isCompact && styles.planButtonCompact]}><View pointerEvents="none" style={styles.planButtonFill} /><View pointerEvents="none" style={styles.planButtonWedge} /><View style={styles.planButtonContent}><Text style={styles.planButtonIcon}>⌁</Text><Text style={styles.planButtonTitle}>Zielwatt{`\n`}setzen</Text><Text style={styles.planButtonArrow}>→</Text></View></Pressable>
    </View>

    <View style={styles.metricsGrid}><MetricCard icon="↻" label="Kadenz" value={String(metrics.cadence)} unit="rpm" tone="blue" /><MetricCard icon="◌" label="Speed" value={metrics.speed.toFixed(1)} unit="km/h" tone="green" /><MetricCard icon="♥" label="Herzfrequenz" value={String(metrics.heartRate ?? 0)} unit="bpm" tone="red" /></View>

    <View style={styles.workoutSection}><View style={styles.sectionHeadingRow}><View><Text style={styles.sectionEyebrow}>TRAININGSBIBLIOTHEK</Text><Text style={styles.sectionTitle}>Workout auswählen</Text></View><Text style={styles.sectionLink}>Alle anzeigen</Text></View><View style={[styles.workoutChoices, isWide && styles.workoutChoicesWide]}><WorkoutChoice icon="▥" title="Nach Struktur" subtitle="Intervalle und Ziele" tone="blue" /><WorkoutChoice icon="♥" title="Nach Herzfrequenz" subtitle="Training nach Bereich" tone="red" /></View></View>
  </>;
}

function MetricCard({ icon, label, value, unit, tone }: { icon: string; label: string; value: string; unit: string; tone: 'blue' | 'green' | 'red' }) {
  return <View style={styles.metricCard}><View style={styles.metricLabelRow}><Text style={[styles.metricIcon, styles[`metric${tone}` as 'metricblue']]}>{icon}</Text><Text numberOfLines={1} style={[styles.metricLabel, styles[`metric${tone}` as 'metricblue']]}>{label}</Text></View><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricUnit}>{unit}</Text><MiniGraph tone={tone} /></View>;
}

function BikeGlyph({ compact = false }: { compact?: boolean }) {
  const glyph = <View style={[styles.bikeGlyph, compact && styles.bikeGlyphCompact]}><View style={[styles.bikeWheel, styles.bikeWheelLeft]} /><View style={[styles.bikeWheel, styles.bikeWheelRight]} /><View style={styles.bikeFrameBottom} /><View style={styles.bikeFrameTop} /><View style={styles.bikeFrameStem} /><View style={styles.bikeHandle} /><View style={styles.bikeSeat} /></View>;
  return compact ? <View style={styles.compactBikeWrap}>{glyph}</View> : glyph;
}

function ConnectionBikeGlyph({ compact = false }: { compact?: boolean }) {
  if (Platform.OS !== 'web') return <BikeGlyph compact={compact} />;
  const SvgElement = 'svg' as unknown as ElementType;
  const SvgShape = 'circle' as unknown as ElementType;
  const SvgPath = 'path' as unknown as ElementType;
  const glyph = <View style={[styles.bikeGlyph, compact && styles.bikeGlyphCompact]}>{createElement(SvgElement, { width: 58, height: 58, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': true }, createElement(SvgShape, { cx: 19, cy: 43, r: 9, stroke: colors.ink, strokeWidth: 2.5 }), createElement(SvgShape, { cx: 47, cy: 43, r: 9, stroke: colors.ink, strokeWidth: 2.5 }), createElement(SvgPath, { d: 'M19 43 29 24l9 19M19 43h19M29 24l8 1 10 18M29 24l-4-4M25 20h-5M47 43l3-18 5-3M50 25l5 0', stroke: colors.ink, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))}</View>;
  return compact ? <View style={styles.compactBikeWrap}>{glyph}</View> : glyph;
}

function MiniGraph({ tone }: { tone: 'blue' | 'green' | 'red' }) {
  const points = tone === 'red' ? [18, 17, 16, 17, 16, 18, 19, 18, 17, 13, 9, 8] : tone === 'green' ? [20, 19, 18, 17, 16, 17, 16, 15, 13, 11, 9, 8] : [20, 20, 19, 18, 16, 15, 14, 15, 14, 11, 9, 10];
  const segmentWidth = 100 / (points.length - 1);
  const toneStyle = tone === 'blue' ? styles.graphBlue : tone === 'green' ? styles.graphGreen : styles.graphRed;
  return <View style={styles.graph}><View style={[styles.graphArea, toneStyle]} /><View style={styles.graphBaseline} />{points.slice(0, -1).map((point, index) => { const deltaY = points[index + 1] - point; const angle = Math.atan2(deltaY, 8) * (180 / Math.PI); return <View key={`${tone}-segment-${index}`} style={[styles.graphSegment, toneStyle, { left: `${index * segmentWidth}%`, top: point, width: `${segmentWidth + 1.5}%`, transform: [{ rotate: `${angle}deg` }] }]} />; })}</View>;
}

function WorkoutChoice({ icon, title, subtitle, tone }: { icon: string; title: string; subtitle: string; tone: 'blue' | 'red' }) {
  return <Pressable accessibilityRole="button" style={styles.workoutChoice}><View style={[styles.workoutChoiceIcon, tone === 'blue' ? styles.workoutChoiceIconBlue : styles.workoutChoiceIconRed]}><Text style={[styles.workoutChoiceIconText, tone === 'blue' ? styles.metricblue : styles.metricred]}>{icon}</Text></View><View style={styles.workoutChoiceCopy}><Text style={styles.workoutChoiceTitle}>{title}</Text><Text style={styles.workoutChoiceSubtitle}>{subtitle}</Text></View><Text style={styles.chevron}>›</Text></Pressable>;
}

function DeviceRow({ icon, title, subtitle, connected, onPress, heart = false }: { icon: string; title: string; subtitle: string; connected: boolean; onPress: () => void; heart?: boolean }) {
  return <View style={styles.deviceRow}><View style={[styles.deviceIcon, heart && styles.deviceIconHeart]}><Text style={[styles.deviceIconText, heart && styles.metricred]}>{icon}</Text></View><View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{subtitle}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`${title} ${connected ? 'trennen' : 'verbinden'}`} onPress={onPress} style={[styles.deviceAction, connected && styles.deviceActionConnected]}><Text style={[styles.deviceActionText, connected && styles.deviceActionTextConnected]}>{connected ? 'Verbunden' : 'Verbinden'}</Text></Pressable></View>;
}

function WorkoutCatalog({ onOpenPlan }: { onOpenPlan: () => void }) {
  return <View style={styles.placeholderScreen}><Text style={styles.screenEyebrow}>WORKOUTS</Text><Text style={styles.screenTitle}>Dein Katalog</Text><Text style={styles.screenIntro}>Wähle eine Struktur oder erstelle schnell einen eigenen Watt-Plan.</Text><Pressable onPress={onOpenPlan} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Eigenen Plan erstellen</Text><Text style={styles.primaryButtonArrow}>→</Text></Pressable><View style={styles.catalogList}><CatalogRow title="Sweet Spot Builder" meta="35 min · 4 Intervalle" color="blue" /><CatalogRow title="Ausdauer locker" meta="45 min · Herzfrequenz Z2" color="green" /><CatalogRow title="Kurze Intervalle" meta="25 min · 6 Intervalle" color="red" /></View></View>;
}

function CatalogRow({ title, meta, color }: { title: string; meta: string; color: 'blue' | 'green' | 'red' }) {
  return <View style={styles.catalogRow}><View style={[styles.catalogDot, color === 'blue' ? styles.graphBlue : color === 'green' ? styles.graphGreen : styles.graphRed]} /><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>{title}</Text><Text style={styles.catalogMeta}>{meta}</Text></View><Text style={styles.chevron}>›</Text></View>;
}

function HistoryScreen() {
  return <View style={styles.placeholderScreen}><Text style={styles.screenEyebrow}>VERLAUF</Text><Text style={styles.screenTitle}>Deine letzten Fahrten</Text><View style={styles.historySummary}><View><Text style={styles.summaryValue}>4:20 h</Text><Text style={styles.summaryLabel}>diese Woche</Text></View><View><Text style={styles.summaryValue}>182 W</Text><Text style={styles.summaryLabel}>Ø Leistung</Text></View><View><Text style={styles.summaryValue}>3</Text><Text style={styles.summaryLabel}>Workouts</Text></View></View><View style={styles.catalogList}><CatalogRow title="Base Builder" meta="Heute · 42 min · 168 W Ø" color="blue" /><CatalogRow title="Freie Fahrt" meta="Gestern · 38 min · 154 W Ø" color="green" /></View></View>;
}

function MoreScreen({ onOpenDevices }: { onOpenDevices: () => void }) {
  return <View style={styles.placeholderScreen}><Text style={styles.screenEyebrow}>MEHR</Text><Text style={styles.screenTitle}>App & Geräte</Text><Text style={styles.screenIntro}>Verbindungen und persönliche Präferenzen an einem Ort.</Text><Pressable onPress={onOpenDevices} style={styles.settingsRow}><Text style={styles.settingsIcon}>⌁</Text><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>Geräte verwalten</Text><Text style={styles.catalogMeta}>Trainer und Herzfrequenzsensoren</Text></View><Text style={styles.chevron}>›</Text></Pressable><View style={styles.settingsRow}><Text style={styles.settingsIcon}>◒</Text><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>Einheiten</Text><Text style={styles.catalogMeta}>Watt, Kilometer und Herzfrequenz</Text></View><Text style={styles.chevron}>›</Text></View></View>;
}

function BottomNav({ activeTab, onChange }: { activeTab: Tab; onChange: (tab: Tab) => void }) {
  const items: Array<{ tab: Tab; icon: string; label: string }> = [{ tab: 'home', icon: '⌂', label: 'Start' }, { tab: 'workouts', icon: '♟', label: 'Workouts' }, { tab: 'history', icon: '◷', label: 'Verlauf' }, { tab: 'more', icon: '•••', label: 'Mehr' }];
  return <View style={styles.bottomNav}>{items.map((item) => <Pressable key={item.tab} accessibilityRole="tab" accessibilityState={{ selected: activeTab === item.tab }} accessibilityLabel={item.label} onPress={() => onChange(item.tab)} style={styles.navItem}><Text style={[styles.navIcon, activeTab === item.tab && styles.navActive]}>{item.icon}</Text><Text style={[styles.navLabel, activeTab === item.tab && styles.navActive]}>{item.label}</Text></Pressable>)}</View>;
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, gap: 15 },
  homeContent: { flex: 1, paddingBottom: 10, gap: 13, justifyContent: 'space-between' },
  homeContentCompact: { gap: 7 },
  wideContent: { paddingHorizontal: 34 },
  topIntro: { gap: 4 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  wordmark: { gap: 0 },
  wordmarkLine: { color: colors.ink, fontSize: 22, fontStyle: 'italic', fontWeight: '900', letterSpacing: -1, lineHeight: 26 },
  wordmarkAccent: { color: colors.accent },
  bikeButton: { alignItems: 'center', minWidth: 58, minHeight: 62, paddingTop: 0 },
  bikeGlyph: { position: 'relative', width: 58, height: 58, borderRadius: 29, backgroundColor: colors.card, boxShadow: '0 6px 16px rgba(20, 34, 53, 0.08)' },
  compactBikeWrap: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  bikeGlyphCompact: { transform: [{ scale: 0.8 }] },
  bikeWheel: { position: 'absolute', bottom: 13, width: 16, height: 16, borderRadius: 9, borderWidth: 2, borderColor: colors.ink },
  bikeWheelLeft: { left: 10 }, bikeWheelRight: { right: 10 },
  bikeFrameBottom: { position: 'absolute', left: 17, bottom: 20, width: 23, height: 2, backgroundColor: colors.ink, transform: [{ rotate: '-12deg' }] },
  bikeFrameTop: { position: 'absolute', left: 21, bottom: 24, width: 16, height: 2, backgroundColor: colors.ink, transform: [{ rotate: '55deg' }] },
  bikeFrameStem: { position: 'absolute', left: 32, bottom: 20, width: 2, height: 15, backgroundColor: colors.ink, transform: [{ rotate: '35deg' }] },
  bikeHandle: { position: 'absolute', right: 13, bottom: 34, width: 8, height: 2, backgroundColor: colors.ink, transform: [{ rotate: '18deg' }] },
  bikeSeat: { position: 'absolute', left: 19, bottom: 35, width: 9, height: 2, backgroundColor: colors.ink },
  connectionDot: { position: 'absolute', top: 1, right: 4, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.background },
  connectionDotWarning: { backgroundColor: colors.warning },
  bikeButtonLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 1 },
  welcomeRow: { flexDirection: 'row', alignItems: 'flex-end' }, welcomeCopy: { flex: 1, minWidth: 0 },
  greeting: { color: colors.muted, fontSize: 13, fontWeight: '600', marginBottom: 3 }, pageTitle: { color: colors.ink, fontSize: 19, lineHeight: 23, fontWeight: '800', letterSpacing: -0.35, flexShrink: 1 },
  targetCard: { flexDirection: 'row', overflow: 'hidden', borderRadius: 20, backgroundColor: colors.card, boxShadow: '0 8px 20px rgba(20, 34, 53, 0.07)' }, targetCardCompact: { borderRadius: 18 },
  targetPanel: { flex: 1, minHeight: 202, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: colors.card, overflow: 'hidden' }, targetPanelCompact: { minHeight: 178, paddingVertical: 12 },
  targetPanelStructure: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.72 }, targetStructureRing: { position: 'absolute', width: 178, height: 178, borderRadius: 89, borderWidth: 1, borderColor: colors.border, right: -72, top: 13 }, targetStructureLineTop: { position: 'absolute', left: 23, right: 20, top: 36, height: 1, backgroundColor: colors.border, opacity: 0.72 }, targetStructureLineBottom: { position: 'absolute', left: 44, right: 38, bottom: 35, height: 1, backgroundColor: colors.border, opacity: 0.62 }, targetStructureRail: { position: 'absolute', top: 23, bottom: 23, left: '50%', width: 1, backgroundColor: colors.border, opacity: 0.45 },
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, sectionLabel: { color: colors.ink, fontSize: 13, fontWeight: '800', letterSpacing: 0.8 }, targetPulse: { color: colors.accent, fontSize: 10 }, targetValue: { color: colors.ink, fontSize: 66, lineHeight: 71, fontWeight: '900', letterSpacing: -3.2, fontVariant: ['tabular-nums'], marginTop: 2 }, targetValueCompact: { fontSize: 58, lineHeight: 62, letterSpacing: -2.8, marginTop: 0 }, targetUnit: { color: colors.muted, fontSize: 15, fontWeight: '800', letterSpacing: 1.5 }, targetUnitCompact: { fontSize: 13, letterSpacing: 1.3 },
  targetStepper: { flexDirection: 'row', alignItems: 'center', width: 162, height: 48, marginTop: 14, borderRadius: 25, backgroundColor: colors.background }, targetStepperCompact: { height: 42, marginTop: 8 }, stepperButton: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }, stepperButtonCompact: { height: 42 }, stepperText: { color: colors.ink, fontSize: 29, fontWeight: '400', lineHeight: 32 }, stepperDivider: { width: 1, height: 25, backgroundColor: colors.border },
  planButton: { position: 'relative', width: 122, minHeight: 202, padding: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' }, planButtonWide: { width: 180 }, planButtonCompact: { minHeight: 178 }, planButtonFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.accent }, planButtonWedge: { position: 'absolute', top: -10, bottom: -10, left: -10, width: 28, backgroundColor: colors.accent, transform: [{ skewX: '-8deg' }] }, planButtonContent: { alignItems: 'center', justifyContent: 'center', zIndex: 1 }, planButtonIcon: { color: colors.ink, fontSize: 27, fontWeight: '900', marginBottom: 8 }, planButtonTitle: { color: colors.ink, fontSize: 18, lineHeight: 23, fontWeight: '900', textAlign: 'center', textTransform: 'uppercase' }, planButtonArrow: { color: colors.ink, fontSize: 29, marginTop: 15 },
  metricsGrid: { flexDirection: 'row', gap: 9 }, metricCard: { flex: 1, minWidth: 0, aspectRatio: 1, padding: 12, borderRadius: 16, backgroundColor: colors.card, overflow: 'hidden', boxShadow: '0 5px 14px rgba(20, 34, 53, 0.055)' }, metricLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 24 }, metricIcon: { fontSize: 15, fontWeight: '900' }, metricLabel: { fontSize: 8.7, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.15, flexShrink: 1 }, metricValue: { color: colors.ink, fontSize: 27, lineHeight: 30, fontWeight: '900', fontVariant: ['tabular-nums'], marginTop: 7 }, metricUnit: { color: colors.muted, fontSize: 11, fontWeight: '700' }, graph: { position: 'absolute', left: 12, right: 12, bottom: 6, height: 27, opacity: 0.82 }, graphArea: { position: 'absolute', left: 0, right: 0, bottom: 2, height: 17, borderRadius: 16, opacity: 0.08 }, graphBaseline: { position: 'absolute', left: 0, right: 0, bottom: 2, height: 1, backgroundColor: colors.border }, graphSegment: { position: 'absolute', height: 3, borderRadius: 3, transformOrigin: 'left center' }, graphBlue: { backgroundColor: colors.blue }, graphGreen: { backgroundColor: colors.green }, graphRed: { backgroundColor: colors.red }, metricblue: { color: colors.blue }, metricgreen: { color: colors.green }, metricred: { color: colors.red },
  workoutSection: { gap: 10 }, sectionHeadingRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 2 }, sectionEyebrow: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 1.3, marginBottom: 4 }, sectionTitle: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 }, sectionLink: { color: colors.accentDark, fontSize: 12, fontWeight: '800', paddingBottom: 2 }, workoutChoices: { gap: 10 }, workoutChoicesWide: { flexDirection: 'row' }, workoutChoice: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 72, padding: 12, borderRadius: 16, backgroundColor: colors.card, borderBottomWidth: 3, borderBottomColor: colors.blue, boxShadow: '0 5px 14px rgba(20, 34, 53, 0.055)' }, workoutChoiceIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, workoutChoiceIconBlue: { backgroundColor: colors.blueSoft }, workoutChoiceIconRed: { backgroundColor: colors.redSoft }, workoutChoiceIconText: { fontSize: 22, fontWeight: '900' }, workoutChoiceCopy: { flex: 1, marginLeft: 12, gap: 3 }, workoutChoiceTitle: { color: colors.ink, fontSize: 15, fontWeight: '900' }, workoutChoiceSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 }, chevron: { color: colors.ink, fontSize: 29, fontWeight: '300', lineHeight: 31 },
  bottomNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', minHeight: 76, paddingHorizontal: 12, paddingBottom: 7, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, boxShadow: '0 -4px 12px rgba(20, 34, 53, 0.04)' }, navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 64, minHeight: 60, gap: 3 }, navIcon: { color: colors.muted, fontSize: 23, lineHeight: 25, fontWeight: '800' }, navLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' }, navActive: { color: colors.blue },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12, 22, 34, 0.36)' }, modalDismissArea: { flex: 1 }, sheet: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colors.background, boxShadow: '0 -8px 24px rgba(20, 34, 53, 0.16)' }, planSheet: { maxHeight: '90%' }, sheetHandle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 3, backgroundColor: colors.border, marginBottom: 20 }, sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }, sheetEyebrow: { color: colors.accentDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 4 }, sheetTitle: { color: colors.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 }, closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: colors.card }, closeButtonText: { color: colors.ink, fontSize: 28, fontWeight: '300', lineHeight: 31 }, sheetIntro: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 12, marginBottom: 18 }, easyChoiceWrap: { marginBottom: 18 }, easyChoice: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, padding: 10, borderRadius: 16, backgroundColor: colors.card }, easyChoiceSelected: { backgroundColor: colors.accentSoft }, easyBikeWrap: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.background, overflow: 'hidden' }, easyBikeScale: { transform: [{ scale: 0.7 }] }, easyChoiceCopy: { flex: 1, gap: 2 }, easyChoiceTitle: { color: colors.ink, fontSize: 16, fontWeight: '900' }, easyChoiceSubtitle: { color: colors.muted, fontSize: 12 }, easyChoiceWatts: { color: colors.accentDark, fontSize: 13, fontWeight: '900' }, powerSectionLabel: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 8 }, powerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, powerChoice: { width: '23%', minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.card }, powerChoiceSelected: { backgroundColor: colors.ink }, powerChoiceValue: { color: colors.ink, fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] }, powerChoiceValueSelected: { color: colors.accent }, powerChoiceUnit: { color: colors.muted, fontSize: 10, fontWeight: '800', marginTop: 1 }, powerChoiceUnitSelected: { color: '#c9d3df' },
  deviceRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, marginBottom: 10, borderRadius: 17, backgroundColor: colors.card }, deviceIcon: { width: 45, height: 45, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.blueSoft }, deviceIconHeart: { backgroundColor: colors.redSoft }, deviceIconText: { color: colors.blue, fontSize: 26, fontWeight: '900' }, deviceCopy: { flex: 1, gap: 2 }, deviceTitle: { color: colors.ink, fontSize: 15, fontWeight: '900' }, deviceSubtitle: { color: colors.muted, fontSize: 12 }, deviceAction: { minHeight: 38, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.background }, deviceActionConnected: { backgroundColor: colors.accentSoft }, deviceActionText: { color: colors.ink, fontSize: 11, fontWeight: '900' }, deviceActionTextConnected: { color: colors.accentDark }, connectionHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 8 }, connectionHintDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent }, connectionHintText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  placeholderScreen: { gap: 17, paddingTop: 20 }, screenEyebrow: { color: colors.accentDark, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 }, screenTitle: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8, marginTop: -9 }, screenIntro: { color: colors.muted, fontSize: 15, lineHeight: 21, maxWidth: 500 }, catalogList: { gap: 10, marginTop: 3 }, catalogRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 16, backgroundColor: colors.card }, catalogDot: { width: 10, height: 10, borderRadius: 5 }, catalogCopy: { flex: 1, gap: 3 }, catalogTitle: { color: colors.ink, fontSize: 15, fontWeight: '900' }, catalogMeta: { color: colors.muted, fontSize: 12 }, historySummary: { flexDirection: 'row', justifyContent: 'space-between', padding: 19, borderRadius: 18, backgroundColor: colors.ink }, summaryValue: { color: colors.accent, fontSize: 21, fontWeight: '900' }, summaryLabel: { color: '#b6c1ce', fontSize: 11, marginTop: 3 }, settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 16, backgroundColor: colors.card }, settingsIcon: { color: colors.blue, fontSize: 24, fontWeight: '900', width: 26, textAlign: 'center' }, primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, marginTop: 9, paddingHorizontal: 18, borderRadius: 15, backgroundColor: colors.accent }, primaryButtonText: { color: colors.ink, fontSize: 15, fontWeight: '900' }, primaryButtonArrow: { color: colors.ink, fontSize: 24, fontWeight: '800' },
});
