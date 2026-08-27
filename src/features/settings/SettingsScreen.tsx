import { useEffect, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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
  const [isFocused, setIsFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [inputValue, setInputValue] = useState(String(value));
  const [inputError, setInputError] = useState(false);
  const percentage = ((value - min) / (max - min)) * 100;

  useEffect(() => {
    setInputValue(String(value));
  }, [value]);

  const normalizeValue = (candidate: number) => Math.min(max, Math.max(min, Math.round(candidate / step) * step));
  const updateFromPosition = (position: number) => {
    if (!trackWidth || disabled) return;
    const next = min + (Math.max(0, Math.min(trackWidth, position)) / trackWidth) * (max - min);
    onChange(normalizeValue(next));
  };
  const commitInput = () => {
    const next = Number(inputValue);
    if (!Number.isFinite(next) || inputValue.trim() === '') {
      setInputError(true);
      setInputValue(String(value));
      return;
    }
    const normalized = normalizeValue(next);
    onChange(normalized);
    setInputValue(String(normalized));
    setInputError(false);
  };
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onPanResponderMove: (_, gestureState) => updateFromPosition((percentage / 100) * trackWidth + gestureState.dx),
  });

  return <View style={[styles.sliderBlock, disabled && localStyles.sliderDisabled]}>
    <View style={styles.sliderHeader}><View style={[styles.sliderCopy, localStyles.sliderCopy]}><Text style={styles.sliderLabel}>{label}</Text><Text style={styles.sliderDescription}>{description}</Text></View>{allowDirectInput ? <View style={localStyles.sliderDirectInputWrap}><TextInput accessibilityLabel={`${label} direkt eingeben`} accessibilityState={{ disabled }} editable={!disabled} keyboardType="numeric" inputMode="numeric" value={inputValue} onChangeText={(text) => { setInputValue(text.replace(/[^0-9]/g, '')); setInputError(false); }} onFocus={() => setIsFocused(true)} onBlur={() => { setIsFocused(false); commitInput(); }} onSubmitEditing={commitInput} style={[localStyles.sliderInput, isFocused && localStyles.sliderInputFocused, inputError && localStyles.sliderInputError]} /><Text style={localStyles.sliderInputUnit}>{unit}</Text></View> : <Text style={styles.sliderValue}>{value} <Text style={styles.sliderUnit}>{unit}</Text></Text>}</View>
    {inputError && <Text style={localStyles.sliderError}>Gib einen Wert zwischen {min} und {max} ein.</Text>}
    <Pressable accessibilityRole="adjustable" accessibilityLabel={`${label} einstellen`} accessibilityState={{ disabled }} accessibilityValue={{ min, max, now: value }} disabled={disabled} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)} onFocus={() => setIsFocused(true)} onBlur={() => setIsFocused(false)} onPressIn={() => setIsPressed(true)} onPressOut={() => setIsPressed(false)} onPress={(event) => updateFromPosition(event.nativeEvent.locationX)} style={[localStyles.sliderTrack, isFocused && localStyles.sliderTrackFocused, isPressed && localStyles.sliderTrackPressed, disabled && localStyles.sliderTrackDisabled]}>
      <View style={[styles.sliderFill, { width: `${percentage}%` }, disabled && localStyles.sliderFillDisabled]} />
      <View {...panResponder.panHandlers} style={[localStyles.sliderThumbHitArea, { left: `${percentage}%` }]}><View style={[styles.sliderThumb, isFocused && localStyles.sliderThumbFocused, isPressed && localStyles.sliderThumbPressed, disabled && localStyles.sliderThumbDisabled]} /></View>
    </Pressable>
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
  sliderTrack: { position: 'relative', height: 48, justifyContent: 'center', borderRadius: 24 },
  sliderTrackPressed: { backgroundColor: colors.blueSoft },
  sliderTrackFocused: { borderWidth: 2, borderColor: colors.ink },
  sliderTrackDisabled: { opacity: 0.5 },
  sliderFillDisabled: { backgroundColor: colors.muted },
  sliderThumbHitArea: { position: 'absolute', width: 48, height: 48, marginLeft: -24, alignItems: 'center', justifyContent: 'center' },
  sliderThumbFocused: { borderColor: colors.ink },
  sliderThumbPressed: { transform: [{ scale: 1.15 }], backgroundColor: colors.ink },
  sliderThumbDisabled: { backgroundColor: colors.muted, boxShadow: 'none' },
  sliderDisabled: { opacity: 0.65 },
  sliderCopy: { minWidth: 0 },
  sliderDirectInputWrap: { width: 82, flexShrink: 0, position: 'relative' },
  sliderInput: { minWidth: 78, minHeight: 44, paddingHorizontal: 9, paddingVertical: 7, borderWidth: 1, borderColor: colors.border, borderRadius: 10, color: colors.ink, fontSize: 19, fontWeight: '900', textAlign: 'right', fontVariant: ['tabular-nums'] },
  sliderInputFocused: { borderWidth: 2, borderColor: colors.ink },
  sliderInputError: { borderColor: colors.red, backgroundColor: colors.redSoft },
  sliderInputUnit: { position: 'absolute', right: 8, bottom: 3, color: colors.muted, fontSize: 9, fontWeight: '800' },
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
