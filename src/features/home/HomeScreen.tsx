import { createElement, useEffect, useRef, type ElementType, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import type { TrainerMetrics } from '@/domain/trainer';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';
import { MotionPressable } from '@/ui/MotionPressable';

export function HomeScreen({ isWide, isDesktop, isCompact, metrics, targetWatts, onOpenDevices, onOpenPlan, onOpenPowerInput, onTargetChange, onOpenWorkoutCollection, trainerConnected, heartRateConnected }: { isWide: boolean; isDesktop: boolean; isCompact: boolean; metrics: TrainerMetrics; targetWatts: number; onOpenDevices: () => void; onOpenPlan: () => void; onOpenPowerInput: (value: number) => void; onTargetChange: (delta: number) => void; onOpenWorkoutCollection: (collection: 'structured' | 'heartRate') => void; trainerConnected: boolean; heartRateConnected: boolean }) {
  const trainerStatus = trainerConnected ? 'Trainer verbunden' : 'Trainer getrennt';
  const heartRateStatus = heartRateConnected ? 'Herzfrequenzband verbunden' : 'Herzfrequenzband getrennt';
  if (isDesktop) return <DesktopHomeLayout metrics={metrics} targetWatts={targetWatts} onOpenDevices={onOpenDevices} onOpenPlan={onOpenPlan} onOpenPowerInput={onOpenPowerInput} onTargetChange={onTargetChange} onOpenWorkoutCollection={onOpenWorkoutCollection} trainerConnected={trainerConnected} heartRateConnected={heartRateConnected} />;
  return <>
    <View style={[styles.topIntro, isWide && styles.topIntroWide]}>
      <View style={styles.headerRow}>
        <View style={styles.wordmark}><Text style={[styles.wordmarkLine, isWide && styles.wordmarkLineWide]}>RIDE <Text style={styles.wordmarkAccent}>YOUR BIKE</Text></Text></View>
        {isWide ? <View style={styles.connectionChips}><DeviceStatusChip icon="⌁" label="Trainer" connected={trainerConnected} onPress={onOpenDevices} /><DeviceStatusChip icon="♡" label="HF-Band" connected={heartRateConnected} onPress={onOpenDevices} /></View> : <MotionPressable accessibilityRole="button" accessibilityLabel={`${trainerStatus}. ${heartRateStatus}. Geräte öffnen`} onPress={onOpenDevices} style={styles.bikeButton}><ConnectionBikeGlyph compact /><View style={[styles.connectionDot, (!trainerConnected || !heartRateConnected) && styles.connectionDotWarning]} /><View style={styles.bikeButtonCopy}><Text style={styles.bikeButtonLabel}>{trainerConnected ? 'Trainer verbunden' : 'Trainer getrennt'}</Text><Text style={styles.bikeButtonHint}>{heartRateConnected ? 'HF-Band verbunden' : 'HF-Band getrennt'}</Text></View></MotionPressable>}
      </View>
      <View style={styles.welcomeRow}><View style={styles.welcomeCopy}><Text style={[styles.greeting, isWide && styles.greetingWide]}>Guten Abend, Luis</Text><Text style={[styles.pageTitle, isWide && styles.pageTitleWide]}>Bereit für die nächste Runde?</Text></View></View>
    </View>

    <View style={[styles.targetCard, isCompact && styles.targetCardCompact, isWide && styles.targetCardWide, isDesktop && styles.targetCardDesktop]}>
      <View style={[styles.targetPanel, isCompact && styles.targetPanelCompact, isWide && styles.targetPanelWide, isDesktop && styles.targetPanelDesktop]}>
        <View pointerEvents="none" style={styles.targetPanelStructure}><View style={styles.targetStructureRing} /><View style={styles.targetStructureLineTop} /><View style={styles.targetStructureLineBottom} /><View style={styles.targetStructureRail} /></View>
        <View style={styles.sectionLabelRow}><Text style={styles.sectionLabel}>AKTUELLES ZIEL</Text><Text style={styles.targetPulse}>●</Text></View>
        <MotionPressable accessibilityRole="button" accessibilityLabel={`Zielwatt ${targetWatts} Watt eingeben`} accessibilityHint="Öffnet die Zahleneingabe" onPress={() => onOpenPowerInput(targetWatts)} style={styles.targetValueButton}><View style={styles.targetValueRow}><Text style={[styles.targetValue, isCompact && styles.targetValueCompact, isWide && styles.targetValueWide]}>{targetWatts}</Text><Text style={[styles.targetValueUnit, isCompact && styles.targetValueUnitCompact, isWide && styles.targetValueUnitWide]}>W</Text></View><Text style={styles.targetCurrent}>{trainerConnected ? `Aktuell: ${Math.round(metrics.power)} W` : 'Aktuell: nicht verfügbar'}</Text></MotionPressable>
        <View style={[styles.targetStepper, isCompact && styles.targetStepperCompact, isWide && styles.targetStepperWide]}><PowerStepButton delta={-5} label="Zielwatt um 5 verringern" onTargetChange={onTargetChange} style={[styles.stepperButton, isCompact && styles.stepperButtonCompact, isWide && styles.stepperButtonWide]}><Text style={[styles.stepperText, isWide && styles.stepperTextWide]}>−</Text></PowerStepButton><View style={[styles.stepperDivider, isWide && styles.stepperDividerWide]} /><PowerStepButton delta={5} label="Zielwatt um 5 erhöhen" onTargetChange={onTargetChange} style={[styles.stepperButton, isCompact && styles.stepperButtonCompact, isWide && styles.stepperButtonWide]}><Text style={[styles.stepperText, isWide && styles.stepperTextWide]}>＋</Text></PowerStepButton></View>
      </View>
      <MotionPressable accessibilityRole="button" accessibilityLabel="Freie Fahrt öffnen" onPress={() => onOpenPlan()} style={[styles.planButton, isWide && styles.planButtonWide, isCompact && styles.planButtonCompact, isDesktop && styles.planButtonDesktop]}><View style={styles.planButtonContent}><Text style={[styles.planButtonIcon, isWide && styles.planButtonIconWide]}>⌁</Text><Text style={[styles.planButtonTitle, isWide && styles.planButtonTitleWide]}>Freie{`\n`}Fahrt</Text><Text style={[styles.planButtonArrow, isWide && styles.planButtonArrowWide]}>→</Text></View></MotionPressable>
    </View>

    <View style={[styles.metricsGrid, isWide && styles.metricsGridWide]}><MetricCard icon="↻" label="Kadenz" value={trainerConnected ? String(metrics.cadence) : '—'} unit={trainerConnected ? 'rpm' : 'nicht verfügbar'} tone="blue" wide={isWide} unavailable={!trainerConnected} unavailableReason="Trainer getrennt" /><MetricCard icon="◌" label="Speed" value={trainerConnected ? metrics.speed.toFixed(1) : '—'} unit={trainerConnected ? 'km/h' : 'nicht verfügbar'} tone="green" wide={isWide} unavailable={!trainerConnected} unavailableReason="Trainer getrennt" /><MetricCard icon="♥" label="Herzfrequenz" value={heartRateConnected && metrics.heartRate !== undefined ? String(metrics.heartRate) : '—'} unit={heartRateConnected ? 'bpm' : 'nicht verfügbar'} tone="red" wide={isWide} unavailable={!heartRateConnected} unavailableReason="Herzfrequenzband getrennt" /></View>

    <View style={[styles.workoutSection, isWide && styles.workoutSectionWide]}><View style={styles.sectionHeadingRow}><Text style={[styles.sectionTitle, isWide && styles.sectionTitleWide]}>Workout auswählen</Text><MotionPressable accessibilityRole="button" accessibilityLabel="Alle Workouts anzeigen" onPress={() => onOpenWorkoutCollection('structured')} style={styles.sectionLinkButton}><Text style={[styles.sectionLink, isWide && styles.sectionLinkWide]}>Alle anzeigen</Text></MotionPressable></View><View style={[styles.workoutChoices, isDesktop && styles.workoutChoicesDesktop]}><WorkoutChoice icon="▥" title="Nach Struktur" subtitle="Intervalle und Ziele" tone="blue" wide={isWide} onPress={() => onOpenWorkoutCollection('structured')} /><WorkoutChoice icon="♥" title="Nach Herzfrequenz" subtitle="Training nach Bereich" tone="red" wide={isWide} onPress={() => onOpenWorkoutCollection('heartRate')} /></View></View>
  </>;
}

function DesktopHomeLayout({ metrics, targetWatts, onOpenDevices, onOpenPlan, onOpenPowerInput, onTargetChange, onOpenWorkoutCollection, trainerConnected, heartRateConnected }: { metrics: TrainerMetrics; targetWatts: number; onOpenDevices: () => void; onOpenPlan: () => void; onOpenPowerInput: (value: number) => void; onTargetChange: (delta: number) => void; onOpenWorkoutCollection: (collection: 'structured' | 'heartRate') => void; trainerConnected: boolean; heartRateConnected: boolean }) {
  return <View style={styles.desktopHomeDashboard}>
    <View style={styles.desktopHomeHeader}>
      <View style={styles.desktopHomeHeaderCopy}>
        <Text style={styles.desktopHomeGreeting}>Guten Abend, Luis</Text>
        <Text style={styles.desktopHomeTitle}>Bereit für die nächste Runde?</Text>
      </View>
      <View style={styles.connectionChips}>
        <DeviceStatusChip icon="⌁" label="Trainer" connected={trainerConnected} onPress={onOpenDevices} />
        <DeviceStatusChip icon="♡" label="HF-Band" connected={heartRateConnected} onPress={onOpenDevices} />
      </View>
    </View>

    <View style={styles.desktopHomeGrid}>
      <View style={styles.desktopHomePrimary}>
        <View style={[styles.targetCard, styles.desktopDashboardTargetCard]}>
          <View style={[styles.targetPanel, styles.targetPanelWide, styles.desktopDashboardTargetPanel]}>
            <View pointerEvents="none" style={styles.targetPanelStructure}><View style={styles.targetStructureRing} /><View style={styles.targetStructureLineTop} /><View style={styles.targetStructureLineBottom} /><View style={styles.targetStructureRail} /></View>
            <View style={styles.sectionLabelRow}><Text style={styles.sectionLabel}>AKTUELLES ZIEL</Text><Text style={styles.targetPulse}>●</Text></View>
            <MotionPressable accessibilityRole="button" accessibilityLabel={`Zielwatt ${targetWatts} Watt eingeben`} accessibilityHint="Öffnet die Zahleneingabe" onPress={() => onOpenPowerInput(targetWatts)} style={styles.targetValueButton}><View style={styles.targetValueRow}><Text style={styles.targetValueWide}>{targetWatts}</Text><Text style={styles.targetValueUnitWide}>W</Text></View><Text style={styles.targetCurrent}>{trainerConnected ? `Aktuell: ${Math.round(metrics.power)} W` : 'Aktuell: nicht verfügbar'}</Text></MotionPressable>
            <View style={[styles.targetStepper, styles.targetStepperWide, styles.desktopDashboardTargetStepper]}><PowerStepButton delta={-5} label="Zielwatt um 5 verringern" onTargetChange={onTargetChange} style={[styles.stepperButton, styles.stepperButtonWide]}><Text style={[styles.stepperText, styles.stepperTextWide]}>−</Text></PowerStepButton><View style={[styles.stepperDivider, styles.stepperDividerWide]} /><PowerStepButton delta={5} label="Zielwatt um 5 erhöhen" onTargetChange={onTargetChange} style={[styles.stepperButton, styles.stepperButtonWide]}><Text style={[styles.stepperText, styles.stepperTextWide]}>＋</Text></PowerStepButton></View>
          </View>
          <MotionPressable accessibilityRole="button" accessibilityLabel="Freie Fahrt öffnen" onPress={onOpenPlan} style={[styles.planButton, styles.planButtonWide, styles.desktopDashboardPlanButton]}><View style={styles.planButtonContent}><Text style={[styles.planButtonIcon, styles.planButtonIconWide]}>⌁</Text><Text style={[styles.planButtonTitle, styles.planButtonTitleWide]}>Freie{`\n`}Fahrt</Text><Text style={[styles.planButtonArrow, styles.planButtonArrowWide]}>→</Text></View></MotionPressable>
        </View>

        <View style={[styles.metricsGrid, styles.metricsGridWide, styles.desktopDashboardMetrics]}>
          <MetricCard icon="↻" label="Kadenz" value={trainerConnected ? String(metrics.cadence) : '—'} unit={trainerConnected ? 'rpm' : 'nicht verfügbar'} tone="blue" wide dashboard unavailable={!trainerConnected} unavailableReason="Trainer getrennt" />
          <MetricCard icon="◌" label="Speed" value={trainerConnected ? metrics.speed.toFixed(1) : '—'} unit={trainerConnected ? 'km/h' : 'nicht verfügbar'} tone="green" wide dashboard unavailable={!trainerConnected} unavailableReason="Trainer getrennt" />
          <MetricCard icon="♥" label="Herzfrequenz" value={heartRateConnected && metrics.heartRate !== undefined ? String(metrics.heartRate) : '—'} unit={heartRateConnected ? 'bpm' : 'nicht verfügbar'} tone="red" wide dashboard unavailable={!heartRateConnected} unavailableReason="Herzfrequenzband getrennt" />
        </View>
      </View>

      <View style={styles.desktopHomeSecondary}>
        <View style={styles.desktopHomeSecondaryHeader}><Text style={styles.desktopHomeSecondaryTitle}>Workouts</Text><MotionPressable accessibilityRole="button" accessibilityLabel="Alle Workouts anzeigen" onPress={() => onOpenWorkoutCollection('structured')}><Text style={styles.desktopHomeSecondaryLink}>Alle anzeigen</Text></MotionPressable></View>
        <View style={styles.desktopDashboardWorkoutChoices}>
          <WorkoutChoice icon="▥" title="Nach Struktur" subtitle="Intervalle und Ziele" tone="blue" wide onPress={() => onOpenWorkoutCollection('structured')} />
          <WorkoutChoice icon="♥" title="Nach Herzfrequenz" subtitle="Training nach Bereich" tone="red" wide onPress={() => onOpenWorkoutCollection('heartRate')} />
        </View>
      </View>
    </View>
  </View>;
}

function DeviceStatusChip({ icon, label, connected, onPress }: { icon: string; label: string; connected: boolean; onPress: () => void }) {
  return <MotionPressable accessibilityRole="button" accessibilityLabel={`${label} ${connected ? 'verbunden' : 'getrennt'}`} onPress={onPress} style={styles.connectionChip}><Text style={styles.connectionChipIcon}>{icon}</Text><View style={[styles.connectionChipDot, !connected && styles.connectionChipDotWarning]} /><View style={styles.connectionChipCopy}><Text style={styles.connectionChipLabel}>{label}</Text><Text style={styles.connectionChipStatus}>{connected ? 'Verbunden' : 'Getrennt'}</Text></View><Text style={styles.connectionChipCheck}>{connected ? '✓' : '!'}</Text></MotionPressable>;
}

function MetricCard({ icon, label, value, unit, tone, wide = false, dashboard = false, unavailable = false, unavailableReason }: { icon: string; label: string; value: string; unit: string; tone: 'blue' | 'green' | 'red'; wide?: boolean; dashboard?: boolean; unavailable?: boolean; unavailableReason?: string }) {
  return <View accessibilityRole="image" accessibilityLabel={`${label}: ${unavailable ? `nicht verfügbar, ${unavailableReason ?? 'Verbindung getrennt'}` : `${value} ${unit}`}`} style={[styles.metricCard, wide && styles.metricCardWide, dashboard && styles.metricCardDashboard, unavailable && styles.metricCardUnavailable]}><View style={styles.metricLabelRow}><Text style={[styles.metricIcon, wide && styles.metricIconWide, dashboard && styles.metricIconDashboard, styles[`metric${tone}` as 'metricblue']]}>{icon}</Text><Text numberOfLines={1} style={[styles.metricLabel, wide && styles.metricLabelWide, dashboard && styles.metricLabelDashboard, styles[`metric${tone}` as 'metricblue']]}>{label}</Text></View><Text style={[styles.metricValue, wide && styles.metricValueWide, dashboard && styles.metricValueDashboard, unavailable && styles.metricValueUnavailable]}>{value}</Text><Text style={[styles.metricUnit, wide && styles.metricUnitWide, dashboard && styles.metricUnitDashboard, unavailable && styles.metricUnitUnavailable]}>{unit}</Text>{unavailable ? <Text style={styles.metricUnavailableHint}>Warten auf Verbindung</Text> : null}</View>;
}

function PowerStepButton({ delta, label, onTargetChange, style, children }: { delta: number; label: string; onTargetChange: (delta: number) => void; style: object; children: ReactNode }) {
  const repeatTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const repeatInterval = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const stopRepeating = () => {
    if (repeatTimer.current) clearTimeout(repeatTimer.current);
    if (repeatInterval.current) clearInterval(repeatInterval.current);
    repeatTimer.current = undefined;
    repeatInterval.current = undefined;
  };

  const startRepeating = () => {
    stopRepeating();
    onTargetChange(delta);
    repeatTimer.current = setTimeout(() => {
      onTargetChange(delta);
      repeatInterval.current = setInterval(() => onTargetChange(delta), 90);
    }, 350);
  };

  useEffect(() => stopRepeating, []);

  return <MotionPressable accessibilityRole="button" accessibilityLabel={label} onPressIn={startRepeating} onPressOut={stopRepeating} style={style}>{children}</MotionPressable>;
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

function WorkoutChoice({ icon, title, subtitle, tone, wide = false, onPress }: { icon: string; title: string; subtitle: string; tone: 'blue' | 'red'; wide?: boolean; onPress: () => void }) {
  return <MotionPressable accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} onPress={onPress} style={[styles.workoutChoice, wide && styles.workoutChoiceWide]}><View style={[styles.workoutChoiceIcon, wide && styles.workoutChoiceIconWide, tone === 'blue' ? styles.workoutChoiceIconBlue : styles.workoutChoiceIconRed]}><Text style={[styles.workoutChoiceIconText, wide && styles.workoutChoiceIconTextWide, tone === 'blue' ? styles.metricblue : styles.metricred]}>{icon}</Text></View><View style={[styles.workoutChoiceCopy, wide && styles.workoutChoiceCopyWide]}><Text style={[styles.workoutChoiceTitle, wide && styles.workoutChoiceTitleWide]}>{title}</Text><Text style={[styles.workoutChoiceSubtitle, wide && styles.workoutChoiceSubtitleWide]}>{subtitle}</Text></View><Text style={[styles.chevron, wide && styles.chevronWide]}>›</Text></MotionPressable>;
}
