import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { styles } from '@/ui/app-styles';

const intervalPreviewFill = { blue: 'rgba(39, 124, 212, 0.28)', green: 'rgba(43, 181, 91, 0.27)', teal: 'rgba(76, 190, 181, 0.26)', yellow: 'rgba(255, 181, 24, 0.27)', orange: 'rgba(255, 116, 32, 0.25)', red: 'rgba(246, 67, 54, 0.24)', recovery: 'rgba(163, 169, 176, 0.18)' };
const intervalPreviewStroke = { blue: '#277cd4', green: '#2bb55b', teal: '#4cbeb5', yellow: '#ffb518', orange: '#ff7420', red: '#f64336', recovery: '#a3a9b0' };
const intervalPreviewHeights = { blue: 38, green: 52, teal: 43, yellow: 63, orange: 72, red: 79, recovery: 31 };
type WorkoutCollection = 'all' | 'structured' | 'heartRate' | 'plans';
export type WorkoutCategory = 'Recovery' | 'Endurance' | 'Zone 2' | 'Tempo' | 'Sweet Spot' | 'VO2max' | 'Aerobic' | 'Intervalle' | 'Quick Workouts' | 'Standard Workouts' | 'Long Rides';

type CatalogWorkout = {
  id: string;
  title: string;
  meta: string;
  categories: string[];
  color: 'blue' | 'green' | 'red';
  duration: string;
  tss: number;
  intensity: number;
  preview: Array<'blue' | 'green' | 'teal' | 'yellow' | 'orange' | 'red' | 'recovery'>;
};

const workoutCategories: WorkoutCategory[] = ['Recovery', 'Endurance', 'Zone 2', 'Tempo', 'Sweet Spot', 'VO2max', 'Aerobic', 'Intervalle', 'Quick Workouts', 'Standard Workouts', 'Long Rides'];

const categoryDescriptions: Record<string, string> = {
  Recovery: 'Locker regenerativ',
  Endurance: 'Ruhige Grundlage',
  'Zone 2': 'Kontrolliert in einer engen Zone',
  VO2max: 'Hohe Sauerstoffaufnahme',
  Aerobic: 'Kadenzwechsel und kurze Tempoanteile',
  Tempo: 'Moderate Intensität, mehr Power',
  'Sweet Spot': '88–94 % FTP',
  Intervalle: 'Strukturierte Belastungswechsel',
  'Quick Workouts': 'Bis zu 30 Minuten',
  'Standard Workouts': '30 bis 60 Minuten',
  'Long Rides': 'Mehr als 60 Minuten',
};

const structuredWorkouts: CatalogWorkout[] = [
  { id: 'easy-reset', title: 'Easy Reset', meta: '20 min - 45-55 % FTP - continuous', categories: ['Recovery', 'Quick Workouts'], color: 'green', duration: '20 min', tss: 10, intensity: 1, preview: ['blue', 'green', 'green', 'green', 'blue'] },
  { id: 'cadence-flush', title: 'Cadence Flush', meta: '35 min - 50-60 % FTP - cadence intervals', categories: ['Recovery', 'Intervalle', 'Standard Workouts'], color: 'green', duration: '35 min', tss: 16, intensity: 1, preview: ['blue', 'green', 'teal', 'green', 'teal', 'green', 'blue'] },
  { id: 'long-recovery-spin', title: 'Long Recovery Spin', meta: '65 min - 50-60 % FTP - continuous', categories: ['Recovery', 'Long Rides'], color: 'green', duration: '65 min', tss: 25, intensity: 1, preview: ['blue', 'green', 'green', 'green', 'green', 'green', 'blue'] },
  { id: 'recovery-cruise', title: 'Recovery Cruise', meta: '45 min - 40-55 % FTP - easy spin', categories: ['Recovery', 'Standard Workouts'], color: 'green', duration: '45 min', tss: 18, intensity: 1, preview: ['blue', 'green', 'green', 'teal', 'green', 'blue'] },
  { id: 'post-ride-unwind', title: 'Post-Ride Unwind', meta: '50 min - 45-55 % FTP - active recovery', categories: ['Recovery', 'Standard Workouts'], color: 'green', duration: '50 min', tss: 20, intensity: 1, preview: ['blue', 'green', 'teal', 'green', 'green', 'blue'] },

  { id: 'compact-endurance', title: 'Compact Endurance', meta: '25 min - 65-72 % FTP - continuous', categories: ['Endurance', 'Quick Workouts'], color: 'blue', duration: '25 min', tss: 22, intensity: 2, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
  { id: 'steady-endurance', title: 'Steady Endurance', meta: '50 min - 65-72 % FTP - continuous', categories: ['Endurance', 'Standard Workouts'], color: 'blue', duration: '50 min', tss: 42, intensity: 2, preview: ['blue', 'green', 'green', 'teal', 'green', 'blue'] },
  { id: 'progressive-endurance', title: 'Progressive Endurance', meta: '75 min - 65-75 % FTP - three stages', categories: ['Endurance', 'Long Rides'], color: 'blue', duration: '75 min', tss: 63, intensity: 2, preview: ['blue', 'green', 'teal', 'yellow', 'green', 'blue'] },
  { id: 'endurance-cruise', title: 'Endurance Cruise', meta: '40 min - 60-70 % FTP - steady base', categories: ['Endurance', 'Standard Workouts'], color: 'blue', duration: '40 min', tss: 32, intensity: 2, preview: ['blue', 'green', 'green', 'teal', 'green', 'blue'] },
  { id: 'endurance-foundation', title: 'Endurance Foundation', meta: '110 min - 60-72 % FTP - long base ride', categories: ['Endurance', 'Long Rides'], color: 'blue', duration: '110 min', tss: 88, intensity: 2, preview: ['blue', 'green', 'green', 'green', 'teal', 'green', 'green', 'blue'] },

  { id: 'zone-2-express', title: 'Zone 2 Express', meta: '28 min - 65-70 % FTP - controlled', categories: ['Zone 2', 'Quick Workouts'], color: 'blue', duration: '28 min', tss: 24, intensity: 2, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
  { id: 'zone-2-blocks', title: 'Zone 2 Blocks', meta: '45 min - 65-72 % FTP - three blocks', categories: ['Zone 2', 'Intervalle', 'Standard Workouts'], color: 'blue', duration: '45 min', tss: 38, intensity: 2, preview: ['blue', 'green', 'teal', 'recovery', 'teal', 'recovery', 'teal', 'blue'] },
  { id: 'zone-2-volume', title: 'Zone 2 Volume', meta: '90 min - 65-72 % FTP - long blocks', categories: ['Zone 2', 'Intervalle', 'Long Rides'], color: 'blue', duration: '90 min', tss: 76, intensity: 2, preview: ['blue', 'green', 'green', 'recovery', 'green', 'recovery', 'green', 'blue'] },
  { id: 'zone-2-steady', title: 'Zone 2 Steady', meta: '60 min - 65-70 % FTP - narrow control', categories: ['Zone 2', 'Standard Workouts'], color: 'blue', duration: '60 min', tss: 50, intensity: 2, preview: ['blue', 'green', 'teal', 'teal', 'green', 'blue'] },
  { id: 'zone-2-long-hold', title: 'Zone 2 Long Hold', meta: '120 min - 65-72 % FTP - controlled volume', categories: ['Zone 2', 'Long Rides'], color: 'blue', duration: '120 min', tss: 100, intensity: 2, preview: ['blue', 'green', 'green', 'green', 'teal', 'green', 'green', 'blue'] },

  { id: 'tempo-starter', title: 'Tempo Starter', meta: '25 min - 80-85 % FTP - three intervals', categories: ['Tempo', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '25 min', tss: 32, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'tempo-triples', title: 'Tempo Triples', meta: '45 min - 80-87 % FTP - three intervals', categories: ['Tempo', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '45 min', tss: 54, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'tempo-builder-guided', title: 'Tempo Builder', meta: '70 min - 80-85 % FTP - long intervals', categories: ['Tempo', 'Intervalle', 'Long Rides'], color: 'red', duration: '70 min', tss: 78, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'tempo-ladder', title: 'Tempo Ladder', meta: '35 min - 76-84 % FTP - rising stages', categories: ['Tempo', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '35 min', tss: 42, intensity: 3, preview: ['blue', 'green', 'yellow', 'teal', 'yellow', 'recovery', 'blue'] },
  { id: 'tempo-endurance', title: 'Tempo Endurance', meta: '85 min - 76-84 % FTP - brisk endurance', categories: ['Tempo', 'Long Rides'], color: 'red', duration: '85 min', tss: 92, intensity: 3, preview: ['blue', 'green', 'yellow', 'yellow', 'teal', 'yellow', 'blue'] },

  { id: 'sweet-spot-express', title: 'Sweet Spot Express', meta: '28 min - 88-92 % FTP - two intervals', categories: ['Sweet Spot', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '28 min', tss: 40, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'sweet-spot-3x10', title: 'Sweet Spot 3x10', meta: '50 min - 88-94 % FTP - three intervals', categories: ['Sweet Spot', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '50 min', tss: 65, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'sweet-spot-3x15', title: 'Sweet Spot 3x15', meta: '75 min - 88-94 % FTP - long intervals', categories: ['Sweet Spot', 'Intervalle', 'Long Rides'], color: 'red', duration: '75 min', tss: 92, intensity: 4, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'sweet-spot-2x12', title: 'Sweet Spot 2x12', meta: '40 min - 88-92 % FTP - two intervals', categories: ['Sweet Spot', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '40 min', tss: 52, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'sweet-spot-long-blocks', title: 'Sweet Spot Long Blocks', meta: '90 min - 88-94 % FTP - long work time', categories: ['Sweet Spot', 'Intervalle', 'Long Rides'], color: 'red', duration: '90 min', tss: 108, intensity: 4, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },

  { id: 'vo2-micro-6x1', title: 'VO2 Micro 6x1', meta: '24 min - 115-120 % FTP - short intervals', categories: ['VO2max', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '24 min', tss: 42, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'vo2-classic-5x3', title: 'VO2 Classic 5x3', meta: '45 min - 110-118 % FTP - five intervals', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '45 min', tss: 66, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'vo2-power-5x4', title: 'VO2 Power 5x4', meta: '65 min - 108-115 % FTP - five long intervals', categories: ['VO2max', 'Intervalle', 'Long Rides'], color: 'red', duration: '65 min', tss: 92, intensity: 5, preview: ['blue', 'green', 'orange', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'vo2-4x4', title: 'VO2 4x4', meta: '50 min - 106-112 % FTP - four intervals', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '50 min', tss: 78, intensity: 5, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'vo2-short-surge', title: 'VO2 Short Surge', meta: '35 min - 108-115 % FTP - short surges', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '35 min', tss: 58, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'orange', 'recovery', 'red', 'blue'] },

  { id: 'cadence-pyramid', title: 'Cadence Pyramid', meta: '25 min - 65-75 % FTP - 80/90/100 rpm', categories: ['Aerobic', 'Intervalle', 'Quick Workouts'], color: 'green', duration: '25 min', tss: 25, intensity: 2, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'green', 'blue'] },
  { id: 'aerobic-rollers', title: 'Aerobic Rollers', meta: '50 min - 70-80 % FTP - changing load', categories: ['Aerobic', 'Intervalle', 'Standard Workouts'], color: 'green', duration: '50 min', tss: 48, intensity: 2, preview: ['blue', 'green', 'yellow', 'teal', 'yellow', 'teal', 'blue'] },
  { id: 'aerobic-builder', title: 'Aerobic Builder', meta: '80 min - Zone 2 plus low tempo', categories: ['Aerobic', 'Intervalle', 'Long Rides'], color: 'green', duration: '80 min', tss: 76, intensity: 3, preview: ['blue', 'green', 'yellow', 'green', 'yellow', 'green', 'blue'] },
  { id: 'aerobic-cadence-flow', title: 'Aerobic Cadence Flow', meta: '40 min - 65-75 % FTP - cadence changes', categories: ['Aerobic', 'Intervalle', 'Standard Workouts'], color: 'green', duration: '40 min', tss: 38, intensity: 2, preview: ['blue', 'green', 'teal', 'yellow', 'teal', 'green', 'blue'] },
  { id: 'aerobic-mixed-ride', title: 'Aerobic Mixed Ride', meta: '60 min - Zone 2 with short tempo parts', categories: ['Aerobic', 'Intervalle', 'Standard Workouts'], color: 'green', duration: '60 min', tss: 58, intensity: 3, preview: ['blue', 'green', 'yellow', 'green', 'yellow', 'teal', 'blue'] },
  { id: 'recovery-spin', title: 'Recovery Spin', meta: '25 min · locker regenerativ', categories: ['Recovery', 'Quick Workouts'], color: 'green', duration: '25 min', tss: 18, intensity: 1, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
  { id: 'endurance-base', title: 'Endurance Base', meta: '60 min · ruhige Grundlage', categories: ['Endurance', 'Zone 2', 'Standard Workouts'], color: 'blue', duration: '60 min', tss: 48, intensity: 2, preview: ['blue', 'green', 'teal', 'green', 'teal', 'blue'] },
  { id: 'tempo-builder', title: 'Tempo Builder', meta: '45 min · moderate Intensität', categories: ['Tempo', 'Standard Workouts'], color: 'red', duration: '45 min', tss: 52, intensity: 2, preview: ['blue', 'green', 'yellow', 'teal', 'yellow', 'blue'] },
  { id: 'sweet-spot-blocks', title: 'Sweet Spot Blocks', meta: '50 min · 88–94 % FTP', categories: ['Sweet Spot', 'Intervalle', 'Standard Workouts'], color: 'blue', duration: '50 min', tss: 65, intensity: 3, preview: ['blue', 'green', 'yellow', 'recovery', 'yellow', 'recovery', 'yellow', 'blue'] },
  { id: 'vo2-max-steps', title: 'VO2 Steps', meta: '30 min · harte Intervalle', categories: ['VO2max', 'Intervalle', 'Standard Workouts'], color: 'red', duration: '30 min', tss: 42, intensity: 4, preview: ['blue', 'green', 'red', 'recovery', 'red', 'recovery', 'red', 'blue'] },
  { id: 'vo2-punch', title: 'VO2 Punch', meta: '24 min · etwa 120 % FTP', categories: ['VO2max', 'Intervalle', 'Quick Workouts'], color: 'red', duration: '24 min', tss: 38, intensity: 4, preview: ['blue', 'green', 'orange', 'recovery', 'orange', 'recovery', 'red', 'blue'] },
  { id: 'long-endurance-ride', title: 'Long Endurance Ride', meta: '90 min · gleichmäßige Ausdauer', categories: ['Endurance', 'Zone 2', 'Long Rides'], color: 'green', duration: '90 min', tss: 70, intensity: 2, preview: ['blue', 'green', 'green', 'green', 'green', 'green', 'blue'] },
];

const heartRateWorkouts: CatalogWorkout[] = [
  { id: 'heart-rate-recovery', title: 'Herzfrequenz · Recovery', meta: '30 min · Zone 1–2', categories: ['Recovery', 'Quick Workouts'], color: 'green', duration: '30 min', tss: 22, intensity: 1, preview: ['blue', 'green', 'recovery', 'green', 'blue'] },
  { id: 'heart-rate-endurance', title: 'Herzfrequenz · Endurance', meta: '50 min · Zone 2', categories: ['Endurance', 'Zone 2', 'Standard Workouts'], color: 'red', duration: '50 min', tss: 45, intensity: 2, preview: ['blue', 'green', 'teal', 'green', 'blue'] },
];

const ownPlanFolders = [
  { title: 'Sweet Spot', meta: '35 min · eigener Plan', count: 1 },
  { title: 'Ausdauer', meta: '45 min · eigener Plan', count: 1 },
  { title: 'Intervalle', meta: '25 min · eigener Plan', count: 1 },
];

const heartRateZones = [
  { label: 'Zone 1', min: 0.5, max: 0.6 },
  { label: 'Zone 2', min: 0.6, max: 0.7 },
  { label: 'Zone 3', min: 0.7, max: 0.8 },
  { label: 'Zone 4', min: 0.8, max: 0.9 },
  { label: 'Zone 5', min: 0.9, max: 1 },
];

const heartRatePrograms = [
  { title: 'Norwegian 4x4', description: '4 harte Intervalle mit aktiver Erholung' },
  { title: 'Ausdauerfahrt', description: 'Gleichmäßig und kontrolliert in Zone 2' },
];

export function WorkoutCatalogTabs({ onOpenPlan, onOpenCategory, maxHeartRate, onMaxHeartRateChange, heartRateConnected }: { onOpenPlan: () => void; onOpenCategory: (category: WorkoutCategory) => void; maxHeartRate: number; onMaxHeartRateChange: (value: number) => void; heartRateConnected: boolean }) {
  const [collection, setCollection] = useState<'structured' | 'heartRate' | 'plans'>('structured');
  const collectionOptions: Array<{ id: 'structured' | 'heartRate' | 'plans'; label: string }> = [
    { id: 'structured', label: 'Structured' },
    { id: 'heartRate', label: 'Herzfrequenz' },
    { id: 'plans', label: 'Deine Pläne' },
  ];

  return <View style={styles.catalogScreen}>
    <Text style={styles.catalogScreenTitle}>Workouts</Text>
    <Pressable onPress={onOpenPlan} style={styles.primaryButton} accessibilityRole="button"><View style={styles.createPlanCopy}><Text style={styles.primaryButtonText}>Eigenen Plan erstellen</Text><Text style={styles.createPlanMeta}>Intervalle und Watt-Ziele selbst festlegen</Text></View><Text style={styles.primaryButtonArrow}>→</Text></Pressable>
    <View style={styles.collectionSwitch} accessibilityRole="tablist">{collectionOptions.map((option) => <Pressable key={option.id} onPress={() => setCollection(option.id)} accessibilityRole="tab" accessibilityState={{ selected: collection === option.id }} style={[styles.collectionOption, collection === option.id && styles.collectionOptionSelected]}><Text style={[styles.collectionOptionText, collection === option.id && styles.collectionOptionTextSelected]}>{option.label}</Text></Pressable>)}</View>

    {collection === 'structured' && <View style={styles.folderList}>{workoutCategories.map((category) => <WorkoutFolderRow key={category} category={category} count={structuredWorkouts.filter((workout) => workout.categories.includes(category)).length} onPress={() => onOpenCategory(category)} />)}</View>}
    {collection === 'heartRate' && <HeartRateCollection maxHeartRate={maxHeartRate} onMaxHeartRateChange={onMaxHeartRateChange} heartRateConnected={heartRateConnected} />}
    {collection === 'plans' && <View style={styles.folderList}>{ownPlanFolders.map((plan) => <OwnPlanFolderRow key={plan.title} {...plan} />)}</View>}
  </View>;
}

function HeartRateCollection({ maxHeartRate, onMaxHeartRateChange, heartRateConnected }: { maxHeartRate: number; onMaxHeartRateChange: (value: number) => void; heartRateConnected: boolean }) {
  const [mode, setMode] = useState<'manual' | 'program'>('manual');
  const [selectedZone, setSelectedZone] = useState(1);
  const [selectedProgram, setSelectedProgram] = useState(heartRatePrograms[0].title);
  const [draftMaxHeartRate, setDraftMaxHeartRate] = useState(String(maxHeartRate));
  const parsedMaxHeartRate = Number(draftMaxHeartRate);
  const safeMaxHeartRate = Number.isFinite(parsedMaxHeartRate) ? Math.min(240, Math.max(100, parsedMaxHeartRate)) : maxHeartRate;
  const activeZone = heartRateZones[selectedZone];
  const zoneMin = Math.round(safeMaxHeartRate * activeZone.min);
  const zoneMax = Math.round(safeMaxHeartRate * activeZone.max);

  const commitMaxHeartRate = () => {
    const value = Math.min(240, Math.max(100, Number(draftMaxHeartRate) || maxHeartRate));
    setDraftMaxHeartRate(String(value));
    onMaxHeartRateChange(value);
  };

  return <View style={styles.heartRateCollection}>
    <View style={styles.heartRateMaxRow}><View style={styles.heartRateMaxCopy}><Text style={styles.heartRateLabel}>Maximale Herzfrequenz</Text><Text style={styles.heartRateHint}>Deine Zonen werden direkt daraus berechnet</Text></View><View style={styles.heartRateInputWrap}><TextInput accessibilityLabel="Maximale Herzfrequenz" value={draftMaxHeartRate} onChangeText={(value) => setDraftMaxHeartRate(value.replace(/[^0-9]/g, ''))} onBlur={commitMaxHeartRate} keyboardType="number-pad" style={styles.heartRateInput} maxLength={3} /><Text style={styles.heartRateInputUnit}>bpm</Text></View></View>
    <View style={styles.heartRateModeSwitch} accessibilityRole="tablist"><Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'manual' }} onPress={() => setMode('manual')} style={[styles.heartRateModeOption, mode === 'manual' && styles.heartRateModeOptionSelected]}><Text style={[styles.heartRateModeText, mode === 'manual' && styles.heartRateModeTextSelected]}>Manuelle Zone</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: mode === 'program' }} onPress={() => setMode('program')} style={[styles.heartRateModeOption, mode === 'program' && styles.heartRateModeOptionSelected]}><Text style={[styles.heartRateModeText, mode === 'program' && styles.heartRateModeTextSelected]}>Programm</Text></Pressable></View>
    {mode === 'manual' ? <View style={styles.heartRateModeContent}><View style={styles.heartRateZoneGrid}>{heartRateZones.map((zone, index) => <Pressable key={zone.label} accessibilityRole="button" accessibilityState={{ selected: selectedZone === index }} onPress={() => setSelectedZone(index)} style={[styles.heartRateZoneOption, selectedZone === index && styles.heartRateZoneOptionSelected]}><Text style={[styles.heartRateZoneLabel, selectedZone === index && styles.heartRateZoneLabelSelected]}>{zone.label}</Text><Text style={[styles.heartRateZoneRange, selectedZone === index && styles.heartRateZoneRangeSelected]}>{Math.round(safeMaxHeartRate * zone.min)}–{Math.round(safeMaxHeartRate * zone.max)}</Text></Pressable>)}</View><View style={styles.heartRateZoneSummary}><Text style={styles.heartRateZoneSummaryLabel}>{activeZone.label}</Text><Text style={styles.heartRateZoneSummaryValue}>{zoneMin}–{zoneMax} bpm</Text></View><HeartRateStartButton label="Start Workout" connected={heartRateConnected} /></View> : <View style={styles.heartRateModeContent}><View style={styles.heartRateProgramList}>{heartRatePrograms.map((program) => <Pressable key={program.title} accessibilityRole="button" accessibilityState={{ selected: selectedProgram === program.title }} onPress={() => setSelectedProgram(program.title)} style={[styles.heartRateProgram, selectedProgram === program.title && styles.heartRateProgramSelected]}><View style={styles.heartRateProgramCopy}><Text style={styles.heartRateProgramTitle}>{program.title}</Text><Text style={styles.heartRateProgramDescription}>{program.description}</Text></View><Text style={styles.heartRateProgramCheck}>{selectedProgram === program.title ? '●' : '○'}</Text></Pressable>)}</View><HeartRateStartButton label={`Starte ${selectedProgram}`} connected={heartRateConnected} /></View>}
  </View>;
}

function HeartRateStartButton({ label, connected }: { label: string; connected: boolean }) {
  return <View style={styles.heartRateStartWrap}><Pressable accessibilityRole="button" accessibilityState={{ disabled: !connected }} disabled={!connected} style={[styles.heartRateStartButton, !connected && styles.heartRateStartButtonDisabled]}><Text style={[styles.heartRateStartText, !connected && styles.heartRateStartTextDisabled]}>{label}</Text><Text style={[styles.heartRateStartArrow, !connected && styles.heartRateStartTextDisabled]}>→</Text></Pressable><Text style={styles.heartRateConnectionHint}>{connected ? 'Herzfrequenzmessgerät verbunden' : 'Verbinde zuerst ein Herzfrequenzmessgerät'}</Text></View>;
}

function OwnPlanFolderRow({ title, meta, count }: { title: string; meta: string; count: number }) {
  return <View style={styles.folderRow}><View style={styles.folderIcon}><Text style={styles.folderIconText}>▱</Text></View><View style={styles.folderCopy}><Text style={styles.folderTitle}>{title}</Text><Text style={styles.folderMeta}>{meta}</Text></View><Text style={styles.folderCount}>{count}</Text><Text style={styles.chevron}>›</Text></View>;
}

export function WorkoutCatalogTabsLegacy({ onOpenPlan, onOpenCategory }: { onOpenPlan: () => void; onOpenCategory: (category: WorkoutCategory) => void }) {
  const [collection, setCollection] = useState<'structured' | 'heartRate' | 'plans'>('structured');
  const collectionOptions: Array<{ id: 'structured' | 'heartRate' | 'plans'; label: string }> = [
    { id: 'structured', label: 'Structured' },
    { id: 'heartRate', label: 'Herzfrequenz' },
    { id: 'plans', label: 'Deine Pläne' },
  ];

  return <View style={styles.catalogScreen}>
    <Text style={styles.catalogScreenTitle}>Workouts</Text>

    <Pressable onPress={onOpenPlan} style={styles.primaryButton} accessibilityRole="button">
      <View style={styles.createPlanCopy}><Text style={styles.primaryButtonText}>Eigenen Plan erstellen</Text><Text style={styles.createPlanMeta}>Intervalle und Watt-Ziele selbst festlegen</Text></View>
      <Text style={styles.primaryButtonArrow}>→</Text>
    </Pressable>

    <View style={styles.collectionSwitch} accessibilityRole="tablist">
      {collectionOptions.map((option) => <Pressable key={option.id} onPress={() => setCollection(option.id)} accessibilityRole="tab" accessibilityState={{ selected: collection === option.id }} style={[styles.collectionOption, collection === option.id && styles.collectionOptionSelected]}><Text style={[styles.collectionOptionText, collection === option.id && styles.collectionOptionTextSelected]}>{option.label}</Text></Pressable>)}
    </View>

    {collection === 'structured' && <View style={styles.folderList}>{workoutCategories.map((category) => {
      const categoryWorkouts = structuredWorkouts.filter((workout) => workout.categories.includes(category));
      return <WorkoutFolderRow key={category} category={category} count={categoryWorkouts.length} onPress={() => onOpenCategory(category)} />;
    })}</View>}

    {collection === 'heartRate' && <View style={styles.catalogList}>{heartRateWorkouts.map((workout) => <CatalogWorkoutRow key={workout.id} workout={workout} />)}</View>}

    {collection === 'plans' && <View style={styles.plansTab}><View style={styles.plansTabHeader}><Text style={styles.plansTabHint}>Deine gespeicherten Pläne</Text><Text style={styles.catalogSectionLink}>Archiv</Text></View><View style={styles.ownPlansBar}><OwnPlanCard title="Sweet Spot" meta="35 min" color="blue" /><OwnPlanCard title="Ausdauer" meta="45 min" color="green" /><OwnPlanCard title="Intervalle" meta="25 min" color="red" /></View></View>}
  </View>;
}

function WorkoutCatalogNew({ onOpenPlan }: { onOpenPlan: () => void }) {
  const [collection, setCollection] = useState<WorkoutCollection>('structured');
  const [expandedCategory, setExpandedCategory] = useState<WorkoutCategory | null>(null);
  const showHeartRate = collection === 'heartRate';
  const showStructured = collection === 'structured';
  const collectionOptions: Array<{ id: WorkoutCollection; label: string }> = [
    { id: 'structured', label: 'Structured' },
    { id: 'heartRate', label: 'Herzfrequenz' },
    { id: 'plans', label: 'Deine Pläne' },
  ];

  return <View style={styles.catalogScreen}>
    <Text style={styles.catalogScreenTitle}>Workouts</Text>

    <Pressable onPress={onOpenPlan} style={styles.primaryButton} accessibilityRole="button">
      <View style={styles.createPlanCopy}><Text style={styles.primaryButtonText}>Eigenen Plan erstellen</Text><Text style={styles.createPlanMeta}>Intervalle und Watt-Ziele selbst festlegen</Text></View>
      <Text style={styles.primaryButtonArrow}>→</Text>
    </Pressable>

    <View style={styles.ownPlansSection}>
      <View style={styles.catalogSectionHeader}><Text style={styles.catalogSectionTitle}>Deine Pläne</Text><Text style={styles.catalogSectionLink}>Archiv</Text></View>
      <View style={styles.ownPlansBar}>
        <OwnPlanCard title="Sweet Spot" meta="35 min" color="blue" />
        <OwnPlanCard title="Ausdauer" meta="45 min" color="green" />
        <OwnPlanCard title="Intervalle" meta="25 min" color="red" />
      </View>
    </View>

    <View style={styles.collectionSwitch} accessibilityRole="tablist">
      {collectionOptions.map((option) => <Pressable key={option.id} onPress={() => setCollection(option.id)} accessibilityRole="tab" accessibilityState={{ selected: collection === option.id }} style={[styles.collectionOption, collection === option.id && styles.collectionOptionSelected]}><Text style={[styles.collectionOptionText, collection === option.id && styles.collectionOptionTextSelected]}>{option.label}</Text></Pressable>)}
    </View>

    {showHeartRate && <View style={styles.catalogSection}>
      <View style={styles.catalogSectionHeader}><View><Text style={styles.catalogSectionTitle}>Herzfrequenz-Trainings</Text><Text style={styles.catalogSectionHint}>Trainiere nach deinen persönlichen Zonen</Text></View><Text style={styles.catalogCount}>2</Text></View>
      <View style={styles.catalogList}>{heartRateWorkouts.map((workout) => <CatalogWorkoutRow key={workout.id} workout={workout} />)}</View>
    </View>}

    {showStructured && <View style={styles.catalogSection}>
      <View style={styles.catalogSectionHeader}><View><Text style={styles.catalogSectionTitle}>Structured Workouts</Text><Text style={styles.catalogSectionHint}>Ordner mit passenden Einheiten</Text></View><Text style={styles.catalogCount}>{structuredWorkouts.length}</Text></View>
      <View style={styles.folderList}>{workoutCategories.map((category) => {
        const categoryWorkouts = structuredWorkouts.filter((workout) => workout.categories.includes(category));
        const isExpanded = expandedCategory === category;
        return <View key={category}><WorkoutFolderRow category={category} count={categoryWorkouts.length} expanded={isExpanded} onPress={() => setExpandedCategory(isExpanded ? null : category)} />{isExpanded && <View style={styles.folderWorkoutList}>{categoryWorkouts.map((workout) => <CatalogWorkoutRow key={workout.id} workout={workout} />)}</View>}</View>;
      })}</View>
    </View>}
  </View>;
}

function CatalogRow({ title, meta, color }: { title: string; meta: string; color: 'blue' | 'green' | 'red' }) {
  return <View style={styles.catalogRow}><View style={[styles.catalogDot, color === 'blue' ? styles.graphBlue : color === 'green' ? styles.graphGreen : styles.graphRed]} /><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>{title}</Text><Text style={styles.catalogMeta}>{meta}</Text></View><Text style={styles.chevron}>›</Text></View>;
}

function OwnPlanCard({ title, meta, color }: { title: string; meta: string; color: 'blue' | 'green' | 'red' }) {
  return <View style={styles.ownPlanCard}><View style={[styles.catalogDot, color === 'blue' ? styles.graphBlue : color === 'green' ? styles.graphGreen : styles.graphRed]} /><Text numberOfLines={1} style={styles.ownPlanTitle}>{title}</Text><Text style={styles.ownPlanMeta}>{meta}</Text></View>;
}

function CatalogWorkoutRow({ workout }: { workout: CatalogWorkout }) {
  return <Pressable accessibilityRole="button" style={styles.catalogWorkoutRow}><View style={[styles.catalogDot, workout.color === 'blue' ? styles.graphBlue : workout.color === 'green' ? styles.graphGreen : styles.graphRed]} /><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>{workout.title}</Text><Text style={styles.catalogMeta}>{workout.meta}</Text><View style={styles.workoutTags}>{workout.categories.slice(0, 3).map((category) => <Text key={category} style={styles.workoutTag}>{category}</Text>)}</View></View><Text style={styles.chevron}>›</Text></Pressable>;
}

function WorkoutFolderRow({ category, count, expanded = false, onPress }: { category: WorkoutCategory; count: number; expanded?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={onPress} style={[styles.folderRow, expanded && styles.folderRowExpanded]}><View style={styles.folderIcon}><Text style={styles.folderIconText}>▱</Text></View><View style={styles.folderCopy}><Text style={styles.folderTitle}>{category}</Text><Text style={styles.folderMeta}>{categoryDescriptions[category]}</Text></View><Text style={styles.folderCount}>{count}</Text><Text style={styles.chevron}>{expanded ? '⌃' : '›'}</Text></Pressable>;
}

export function IntervalSelectionScreen({ category, onBack }: { category: WorkoutCategory; onBack: () => void }) {
  const workouts = structuredWorkouts.filter((workout) => workout.categories.includes(category));
  return <View style={styles.intervalScreen}>
    <View style={styles.intervalHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Zurück zu den Workout-Ordnern" onPress={onBack} style={styles.intervalBackButton}><Text style={styles.intervalBackIcon}>‹</Text></Pressable>
      <View style={styles.intervalHeaderCopy}><Text style={styles.intervalScreenTitle}>{category}</Text><Text style={styles.intervalScreenSubtitle}>{workouts.length} {workouts.length === 1 ? 'Alternative' : 'Alternativen'}</Text></View>
    </View>
    <View style={styles.intervalDivider} />
    <View style={styles.intervalList}>{workouts.map((workout) => <IntervalWorkoutRow key={workout.id} workout={workout} />)}</View>
  </View>;
}

function IntervalWorkoutRow({ workout }: { workout: CatalogWorkout }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${workout.title}, ${workout.duration}, TSS ${workout.tss}`} style={styles.intervalWorkoutRow}>
    <View style={styles.intervalTitleRow}><Text style={styles.intervalWorkoutTitle}>{workout.title}</Text><Text style={styles.intervalChevron}>›</Text></View>
    <View style={styles.intervalMetaRow}><Text style={styles.intervalMetaIcon}>◷</Text><Text style={styles.intervalMetaText}>{workout.duration}</Text><Text style={styles.intervalMetaDivider}>|</Text><Text style={styles.intervalRating}>{'★'.repeat(workout.intensity)}{'☆'.repeat(5 - workout.intensity)}</Text><Text style={styles.intervalMetaDivider}>|</Text><Text style={styles.intervalMetaText}>TSS {workout.tss}</Text></View>
    <View style={styles.intervalPreview}><Text style={styles.ftpGuide}>FTP 230 W</Text><View style={styles.ftpLine} /><View style={styles.intervalBars}>{workout.preview.map((zone, index) => <View key={`${zone}-${index}`} style={[styles.intervalBar, { height: intervalPreviewHeights[zone], backgroundColor: intervalPreviewFill[zone], borderColor: intervalPreviewStroke[zone] }]} />)}</View></View>
  </Pressable>;
}

function WorkoutCatalog({ onOpenPlan }: { onOpenPlan: () => void }) {
  return <View style={styles.placeholderScreen}><Text style={styles.screenEyebrow}>WORKOUTS</Text><Text style={styles.screenTitle}>Dein Katalog</Text><Text style={styles.screenIntro}>Wähle eine Struktur oder erstelle schnell einen eigenen Watt-Plan.</Text><Pressable onPress={onOpenPlan} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Eigenen Plan erstellen</Text><Text style={styles.primaryButtonArrow}>→</Text></Pressable><View style={styles.catalogList}><CatalogRow title="Sweet Spot Builder" meta="35 min · 4 Intervalle" color="blue" /><CatalogRow title="Ausdauer locker" meta="45 min · Herzfrequenz Z2" color="green" /><CatalogRow title="Kurze Intervalle" meta="25 min · 6 Intervalle" color="red" /></View></View>;
}
