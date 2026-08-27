import { createElement, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, TextInput, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import type { UserSettings } from '@/profile/user-settings';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';

export type IntegrationStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

type MoreScreenProps = {
  settings: UserSettings;
  onSettingsChange: (updates: Partial<UserSettings>) => void;
  onOpenDevices: () => void;
  appleHealthStatus: IntegrationStatus;
  stravaStatus: IntegrationStatus;
  stravaError?: string;
  onAppleHealthAction: () => void;
  onStravaAction: () => void;
  onOpenHelp: () => void;
  onOpenPrivacy: () => void;
  onExportData: () => void;
  onResetPersonalData: () => void;
};

export function MoreScreen({
  settings,
  onSettingsChange,
  onOpenDevices,
  appleHealthStatus,
  stravaStatus,
  stravaError,
  onAppleHealthAction,
  onStravaAction,
  onOpenHelp,
  onOpenPrivacy,
  onExportData,
  onResetPersonalData,
}: MoreScreenProps) {
  return <View style={styles.settingsScreen}>
    <Text style={styles.screenEyebrow}>MEHR</Text>
    <Text style={styles.screenTitle}>App & Geräte</Text>
    <Text style={styles.screenIntro}>Verbindungen und persönliche Präferenzen an einem Ort.</Text>

    <Pressable accessibilityRole="button" onPress={onOpenDevices} style={({ pressed }) => [styles.settingsRow, pressed && localStyles.rowPressed]}>
      <Text style={styles.settingsIcon}>⌁</Text>
      <View style={styles.catalogCopy}><Text style={styles.catalogTitle}>Geräte verwalten</Text><Text style={styles.catalogMeta}>2 aktive Geräte · zuletzt verwendete Verbindungen</Text></View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Training</Text><Text style={styles.settingsSectionHint}>Persönliche Werte für Zonen und Ziele</Text></View></View>
      <View style={styles.settingsPanel}>
        <SettingsSlider label="FTP" description="Watt-Zonen und strukturierte Workouts" value={settings.ftp} unit="W" min={50} max={500} step={5} allowDirectInput onChange={(ftp) => onSettingsChange({ ftp })} />
        <View style={styles.settingsDivider} />
        <SettingsSlider label="Maximale Herzfrequenz" description="Grundlage für Herzfrequenz-Zonen" value={settings.maxHeartRate} unit="bpm" min={100} max={240} step={1} onChange={(maxHeartRate) => onSettingsChange({ maxHeartRate })} />
      </View>
    </View>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Personalisierung</Text><Text style={styles.settingsSectionHint}>So zeigt Ride Your Bike deine Daten</Text></View></View>
      <View style={styles.settingsPanel}>
        <PreferenceBlock title="Entfernung" description="Einheit für Geschwindigkeit und Strecken" value={settings.distanceUnit} options={[{ value: 'km', label: 'Kilometer' }, { value: 'mi', label: 'Meilen' }]} onChange={(distanceUnit) => onSettingsChange({ distanceUnit: distanceUnit as UserSettings['distanceUnit'] })} />
        <View style={styles.settingsDivider} />
        <PreferenceBlock title="Zeitformat" description="Darstellung von Uhrzeiten und Dauer" value={settings.timeFormat} options={[{ value: '24h', label: '24 Stunden' }, { value: '12h', label: '12 Stunden' }]} onChange={(timeFormat) => onSettingsChange({ timeFormat: timeFormat as UserSettings['timeFormat'] })} />
        <View style={styles.settingsDivider} />
        <SettingsToggleRow title="Display wach halten" description="Während eines Workouts eingeschaltet lassen" value={settings.keepScreenAwake} onChange={(keepScreenAwake) => onSettingsChange({ keepScreenAwake })} />
      </View>
    </View>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>App-Verbindungen</Text><Text style={styles.settingsSectionHint}>Du bestimmst, welche Trainingsdaten synchronisiert werden.</Text></View></View>
      <View style={styles.settingsPanel}>
        <IntegrationRow icon="♥" title="Apple Health" description="Abgeschlossene Workouts und Herzfrequenz werden in Apple Health geschrieben." status={appleHealthStatus} onPress={onAppleHealthAction} />
        <View style={styles.settingsDivider} />
        <IntegrationRow icon="S" title="Strava" description="Verbinde dein Strava-Konto über OAuth." status={stravaStatus} errorMessage={stravaError} onPress={onStravaAction} orange />
      </View>
    </View>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Daten & Hilfe</Text><Text style={styles.settingsSectionHint}>Kontrolle über deine persönlichen App-Daten</Text></View></View>
      <View style={styles.settingsPanel}>
        <SettingsActionRow title="Hilfe & Support" description="Antworten zu Geräten, Workouts und Verbindungen" onPress={onOpenHelp} />
        <View style={styles.settingsDivider} />
        <SettingsActionRow title="Datenschutz" description="Welche Daten lokal gespeichert und geteilt werden" onPress={onOpenPrivacy} />
        <View style={styles.settingsDivider} />
        <SettingsActionRow title="Daten exportieren" description="Persönliche Einstellungen als JSON-Datei teilen" onPress={onExportData} />
        <View style={styles.settingsDivider} />
        <SettingsActionRow title="Persönliche Daten zurücksetzen" description="Einstellungen und App-Verbindungen löschen" onPress={onResetPersonalData} destructive />
      </View>
    </View>
  </View>;
}

function SettingsSlider({ label, description, value, unit, min, max, step, onChange, allowDirectInput = false, disabled = false }: { label: string; description: string; value: number; unit: string; min: number; max: number; step: number; onChange: (value: number) => void; allowDirectInput?: boolean; disabled?: boolean }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const [trackPageX, setTrackPageX] = useState<number | null>(null);
  const [isTrackFocused, setIsTrackFocused] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [inputValue, setInputValue] = useState(String(Number.isFinite(value) ? value : min));
  const [inputError, setInputError] = useState(false);
  const trackRef = useRef<View>(null);

  const normalizeValue = useCallback((candidate: number) => {
    if (!Number.isFinite(candidate)) return min;
    const stepped = min + Math.round((candidate - min) / step) * step;
    return Math.min(max, Math.max(min, stepped));
  }, [max, min, step]);
  const safeValue = normalizeValue(value);
  const percentage = ((safeValue - min) / (max - min)) * 100;

  useEffect(() => {
    setInputValue(String(safeValue));
    if (!Number.isFinite(value)) onChange(safeValue);
  }, [onChange, safeValue, value]);

  const updateFromPosition = (position: number) => {
    if (!trackWidth || disabled) return;
    const next = min + (Math.max(0, Math.min(trackWidth, position)) / trackWidth) * (max - min);
    onChange(normalizeValue(next));
  };
  const updateFromResponderEvent = useCallback((event: GestureResponderEvent) => {
    const nativeEvent = event.nativeEvent;
    const locationX = Number(nativeEvent.locationX);
    if (Number.isFinite(locationX)) {
      updateFromPosition(locationX);
      return;
    }
    const pageX = Number(nativeEvent.pageX);
    if (Number.isFinite(pageX) && trackPageX !== null) updateFromPosition(pageX - trackPageX);
  }, [trackPageX, trackWidth, disabled, min, max, normalizeValue, onChange]);
  const measureTrack = useCallback(() => {
    trackRef.current?.measureInWindow((x) => setTrackPageX(x));
  }, []);
  const handleTrackLayout = useCallback((event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
    if (Platform.OS !== 'web') measureTrack();
  }, [measureTrack]);
  const commitInput = () => {
    const next = Number(inputValue);
    if (!Number.isFinite(next) || inputValue.trim() === '') {
      setInputError(true);
      setInputValue(String(safeValue));
      return;
    }
    const normalized = normalizeValue(next);
    onChange(normalized);
    setInputValue(String(normalized));
    setInputError(false);
  };
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onMoveShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: (event) => {
      setIsPressed(true);
      updateFromResponderEvent(event);
    },
    onPanResponderMove: updateFromResponderEvent,
    onPanResponderRelease: () => setIsPressed(false),
    onPanResponderTerminate: () => setIsPressed(false),
    onPanResponderTerminationRequest: () => false,
  }), [disabled, updateFromResponderEvent]);

  const webRangeInputStyle: CSSProperties = {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    margin: 0,
    opacity: 0,
    cursor: disabled ? 'default' : 'ew-resize',
  };
  const webRangeInput = Platform.OS === 'web' ? createElement('input', {
    type: 'range',
    min,
    max,
    step,
    value: safeValue,
    disabled,
    'aria-label': `${label} einstellen`,
    onChange: (event: { currentTarget: { value: string } }) => {
      const next = Number(event.currentTarget.value);
      if (Number.isFinite(next)) onChange(normalizeValue(next));
    },
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      const next = event.key === 'Home'
        ? min
        : event.key === 'End'
          ? max
          : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
            ? safeValue - step
            : event.key === 'ArrowRight' || event.key === 'ArrowUp'
              ? safeValue + step
              : null;
      if (next === null) return;
      event.preventDefault();
      onChange(normalizeValue(next));
    },
    onFocus: () => setIsTrackFocused(true),
    onBlur: () => setIsTrackFocused(false),
    onMouseDown: () => setIsPressed(true),
    onMouseUp: () => setIsPressed(false),
    style: webRangeInputStyle,
  }) : null;
  const nativeAccessibilityProps = Platform.OS === 'web' ? {} : {
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: `${label} einstellen`,
    accessibilityState: { disabled },
    accessibilityValue: { min, max, now: safeValue },
    accessibilityActions: [{ name: 'increment' as const }, { name: 'decrement' as const }],
    onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
      const delta = event.nativeEvent.actionName === 'increment' ? step : event.nativeEvent.actionName === 'decrement' ? -step : 0;
      if (delta) onChange(normalizeValue(safeValue + delta));
    },
  };

  return <View style={[styles.sliderBlock, disabled && localStyles.sliderDisabled]}>
    <View style={styles.sliderHeader}><View style={[styles.sliderCopy, localStyles.sliderCopy]}><Text style={styles.sliderLabel}>{label}</Text><Text style={styles.sliderDescription}>{description}</Text></View>{allowDirectInput ? <View style={[localStyles.sliderDirectInputWrap, isInputFocused && localStyles.sliderInputFocused, inputError && localStyles.sliderInputError]}><TextInput accessibilityLabel={`${label} direkt eingeben`} accessibilityState={{ disabled }} editable={!disabled} keyboardType="numeric" inputMode="numeric" value={inputValue} onChangeText={(text) => { setInputValue(text.replace(/[^0-9]/g, '')); setInputError(false); }} onFocus={() => setIsInputFocused(true)} onBlur={() => { setIsInputFocused(false); commitInput(); }} onSubmitEditing={commitInput} style={localStyles.sliderInput} /><Text style={localStyles.sliderInputUnit}>{unit}</Text></View> : <Text style={styles.sliderValue}>{safeValue} <Text style={styles.sliderUnit}>{unit}</Text></Text>}</View>
    {inputError && <Text style={localStyles.sliderError}>Gib einen Wert zwischen {min} und {max} ein.</Text>}
    <View ref={trackRef} {...nativeAccessibilityProps} onLayout={handleTrackLayout} style={[localStyles.sliderTrack, isPressed && localStyles.sliderTrackPressed, disabled && localStyles.sliderTrackDisabled]}>
      <View pointerEvents="none" style={[styles.sliderFill, { width: `${percentage}%` }, disabled && localStyles.sliderFillDisabled]} />
      <View pointerEvents="none" style={[localStyles.sliderThumbHitArea, { left: `${percentage}%` }]}><View style={[styles.sliderThumb, isTrackFocused && localStyles.sliderThumbFocused, isPressed && localStyles.sliderThumbPressed, disabled && localStyles.sliderThumbDisabled]} /></View>
      {Platform.OS === 'web' ? webRangeInput : <View {...panResponder.panHandlers} style={localStyles.nativeSliderInput} />}
    </View>
    <View style={styles.sliderScale}><Text style={styles.sliderScaleText}>{min} {unit}</Text><Text style={styles.sliderScaleText}>{max} {unit}</Text></View>
  </View>;
}

function PreferenceBlock({ title, description, value, options, onChange }: { title: string; description: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  return <View style={styles.preferenceBlock}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text><View style={styles.segmentedControl}>{options.map((option) => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected: option.value === value }} onPress={() => onChange(option.value)} style={({ pressed }) => [styles.segmentedOption, localStyles.segmentedOptionTouch, option.value === value && styles.segmentedOptionSelected, pressed && localStyles.segmentedOptionPressed]}><Text style={[styles.segmentedOptionText, option.value === value && styles.segmentedOptionTextSelected]}>{option.label}</Text></Pressable>)}</View></View>;
}

function SettingsToggleRow({ title, description, value, onChange }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={styles.toggleRow}><View style={styles.catalogCopy}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text></View><View style={localStyles.toggleHitArea}><Toggle value={value} onChange={onChange} label={title} /></View></View>;
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={({ pressed }) => [styles.toggle, value && styles.toggleOn, pressed && localStyles.togglePressed]}><View style={[styles.toggleThumb, value && styles.toggleThumbOn]} /></Pressable>;
}

function IntegrationRow({ icon, title, description, status, errorMessage, onPress, orange = false }: { icon: string; title: string; description: string; status: IntegrationStatus; errorMessage?: string; onPress: () => void; orange?: boolean }) {
  const statusText = status === 'connected' ? 'Verbunden' : status === 'connecting' ? 'Wird verbunden …' : status === 'error' ? 'Verbindung fehlgeschlagen' : 'Nicht verbunden';
  const actionText = status === 'connected' ? 'Trennen' : status === 'connecting' ? 'Wird verbunden' : status === 'error' ? 'Erneut versuchen' : 'Verbinden';
  return <View style={styles.integrationRow}><View style={[styles.integrationIcon, orange && styles.integrationIconOrange]}><Text style={styles.integrationIconText}>{icon}</Text></View><View style={styles.catalogCopy}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text><Text style={[localStyles.integrationStatus, status === 'connected' && localStyles.integrationStatusConnected, status === 'error' && localStyles.integrationStatusError]}>{errorMessage ?? statusText}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`${title} ${actionText.toLowerCase()}`} accessibilityState={{ busy: status === 'connecting' }} disabled={status === 'connecting'} onPress={onPress} style={({ pressed }) => [localStyles.integrationAction, status === 'connected' && localStyles.integrationActionConnected, status === 'error' && localStyles.integrationActionError, status === 'connecting' && localStyles.integrationActionDisabled, pressed && localStyles.integrationActionPressed]}><Text style={[localStyles.integrationActionText, status === 'connected' && localStyles.integrationActionTextConnected, status === 'error' && localStyles.integrationActionTextError]}>{actionText}</Text></Pressable></View>;
}

function SettingsActionRow({ title, description, onPress, destructive = false }: { title: string; description: string; onPress: () => void; destructive?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [localStyles.settingsActionRow, pressed && localStyles.rowPressed]}><View style={localStyles.settingsActionCopy}><Text style={[styles.preferenceTitle, destructive && localStyles.destructiveText]}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text></View><Text style={[styles.chevron, destructive && localStyles.destructiveText]}>›</Text></Pressable>;
}

const localStyles = StyleSheet.create({
  rowPressed: { backgroundColor: colors.blueSoft },
  sliderTrack: { position: 'relative', height: 44, justifyContent: 'center', borderRadius: 12 },
  sliderTrackPressed: { backgroundColor: colors.blueSoft },
  sliderTrackDisabled: { opacity: 0.5 },
  sliderFillDisabled: { backgroundColor: colors.muted },
  sliderThumbHitArea: { position: 'absolute', width: 48, height: 48, marginLeft: -24, alignItems: 'center', justifyContent: 'center' },
  sliderThumbFocused: { borderColor: colors.ink, transform: [{ scale: 1.12 }] },
  sliderThumbPressed: { transform: [{ scale: 1.15 }], backgroundColor: colors.ink },
  sliderThumbDisabled: { backgroundColor: colors.muted, boxShadow: 'none' },
  nativeSliderInput: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sliderDisabled: { opacity: 0.65 },
  sliderCopy: { minWidth: 0 },
  sliderDirectInputWrap: { flexDirection: 'row', alignItems: 'baseline', width: 88, minHeight: 40, flexShrink: 0, gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 11, backgroundColor: colors.background },
  sliderInput: { flex: 1, minWidth: 0, minHeight: 28, padding: 0, borderWidth: 0, color: colors.ink, fontSize: 19, fontWeight: '900', textAlign: 'right', fontVariant: ['tabular-nums'] },
  sliderInputFocused: { borderWidth: 2, borderColor: colors.blue, paddingHorizontal: 8, paddingVertical: 4 },
  sliderInputError: { borderWidth: 1, borderColor: colors.red, backgroundColor: colors.redSoft },
  sliderInputUnit: { color: colors.muted, fontSize: 10, fontWeight: '800' },
  sliderError: { color: colors.red, fontSize: 11, lineHeight: 15 },
  segmentedOptionTouch: { minHeight: 44 },
  segmentedOptionPressed: { backgroundColor: colors.blueSoft },
  toggleHitArea: { minWidth: 48, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  togglePressed: { opacity: 0.72 },
  integrationStatus: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: '800', marginTop: 3 },
  integrationStatusConnected: { color: colors.green },
  integrationStatusError: { color: colors.red },
  integrationAction: { minWidth: 104, minHeight: 44, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.background },
  integrationActionConnected: { backgroundColor: colors.accentSoft },
  integrationActionError: { backgroundColor: colors.redSoft },
  integrationActionDisabled: { opacity: 0.7 },
  integrationActionPressed: { transform: [{ scale: 0.97 }] },
  integrationActionText: { color: colors.ink, fontSize: 11, fontWeight: '900', textAlign: 'center' },
  integrationActionTextConnected: { color: colors.accentDark },
  integrationActionTextError: { color: colors.red },
  settingsActionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 },
  settingsActionCopy: { flex: 1, gap: 3 },
  destructiveText: { color: colors.red },
});
