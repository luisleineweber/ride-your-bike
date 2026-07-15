import { useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import type { UserSettings } from '@/profile/user-settings';
import { styles } from '@/ui/app-styles';
export function MoreScreen({ settings, onSettingsChange, onOpenDevices, appleHealthConnected, stravaConnected, onToggleAppleHealth, onToggleStrava }: { settings: UserSettings; onSettingsChange: (updates: Partial<UserSettings>) => void; onOpenDevices: () => void; appleHealthConnected: boolean; stravaConnected: boolean; onToggleAppleHealth: () => void; onToggleStrava: () => void }) {
  return <View style={styles.settingsScreen}>
    <Text style={styles.screenEyebrow}>MEHR</Text>
    <Text style={styles.screenTitle}>App & Geräte</Text>
    <Text style={styles.screenIntro}>Verbindungen und persönliche Präferenzen an einem Ort.</Text>

    <Pressable accessibilityRole="button" onPress={onOpenDevices} style={styles.settingsRow}>
      <Text style={styles.settingsIcon}>⌁</Text>
      <View style={styles.catalogCopy}><Text style={styles.catalogTitle}>Geräte verwalten</Text><Text style={styles.catalogMeta}>2 aktive Geräte · zuletzt verwendete Verbindungen</Text></View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Training</Text><Text style={styles.settingsSectionHint}>Persönliche Werte für Zonen und Ziele</Text></View></View>
      <View style={styles.settingsPanel}>
        <SettingsSlider label="FTP" description="Watt-Zonen und strukturierte Workouts" value={settings.ftp} unit="W" min={50} max={500} step={5} onChange={(ftp) => onSettingsChange({ ftp })} />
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
        <SettingsToggleRow title="Standort" description={settings.location} value={settings.autoLocation} onChange={(autoLocation) => onSettingsChange({ autoLocation })} />
        <View style={styles.settingsDivider} />
        <SettingsToggleRow title="Display wach halten" description="Während eines Workouts eingeschaltet lassen" value={settings.keepScreenAwake} onChange={(keepScreenAwake) => onSettingsChange({ keepScreenAwake })} />
      </View>
    </View>

    <View style={styles.settingsSection}>
      <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>App-Verbindungen</Text><Text style={styles.settingsSectionHint}>Trainingsdaten exportieren</Text></View></View>
      <View style={styles.settingsPanel}>
        <IntegrationRow icon="♥" title="Apple Health" description="Workouts und Herzfrequenz exportieren" connected={appleHealthConnected} onPress={onToggleAppleHealth} />
        <View style={styles.settingsDivider} />
        <IntegrationRow icon="S" title="Strava" description="Abgeschlossene Fahrten exportieren" connected={stravaConnected} onPress={onToggleStrava} orange />
      </View>
    </View>
  </View>;
}

function SettingsSlider({ label, description, value, unit, min, max, step, onChange }: { label: string; description: string; value: number; unit: string; min: number; max: number; step: number; onChange: (value: number) => void }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const percentage = ((value - min) / (max - min)) * 100;
  const updateFromPosition = (position: number) => {
    if (!trackWidth) return;
    const next = min + (Math.max(0, Math.min(trackWidth, position)) / trackWidth) * (max - min);
    onChange(Math.round(next / step) * step);
  };
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => undefined,
    onPanResponderMove: (_, gestureState) => updateFromPosition((percentage / 100) * trackWidth + gestureState.dx),
  });

  return <View style={styles.sliderBlock}>
    <View style={styles.sliderHeader}><View style={styles.sliderCopy}><Text style={styles.sliderLabel}>{label}</Text><Text style={styles.sliderDescription}>{description}</Text></View><Text style={styles.sliderValue}>{value} <Text style={styles.sliderUnit}>{unit}</Text></Text></View>
    <Pressable accessibilityRole="adjustable" accessibilityLabel={`${label} einstellen`} accessibilityValue={{ min, max, now: value }} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)} onPress={(event) => updateFromPosition(event.nativeEvent.locationX)} style={styles.sliderTrack}>
      <View style={[styles.sliderFill, { width: `${percentage}%` }]} />
      <View {...panResponder.panHandlers} style={[styles.sliderThumb, { left: `${percentage}%` }]} />
    </Pressable>
    <View style={styles.sliderScale}><Text style={styles.sliderScaleText}>{min} {unit}</Text><Text style={styles.sliderScaleText}>{max} {unit}</Text></View>
  </View>;
}

function PreferenceBlock({ title, description, value, options, onChange }: { title: string; description: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  return <View style={styles.preferenceBlock}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text><View style={styles.segmentedControl}>{options.map((option) => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected: option.value === value }} onPress={() => onChange(option.value)} style={[styles.segmentedOption, option.value === value && styles.segmentedOptionSelected]}><Text style={[styles.segmentedOptionText, option.value === value && styles.segmentedOptionTextSelected]}>{option.label}</Text></Pressable>)}</View></View>;
}

function SettingsToggleRow({ title, description, value, onChange }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={styles.toggleRow}><View style={styles.catalogCopy}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text></View><Toggle value={value} onChange={onChange} label={title} /></View>;
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={[styles.toggle, value && styles.toggleOn]}><View style={[styles.toggleThumb, value && styles.toggleThumbOn]} /></Pressable>;
}

function IntegrationRow({ icon, title, description, connected, onPress, orange = false }: { icon: string; title: string; description: string; connected: boolean; onPress: () => void; orange?: boolean }) {
  return <View style={styles.integrationRow}><View style={[styles.integrationIcon, orange && styles.integrationIconOrange]}><Text style={styles.integrationIconText}>{icon}</Text></View><View style={styles.catalogCopy}><Text style={styles.preferenceTitle}>{title}</Text><Text style={styles.preferenceDescription}>{description}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`${title} ${connected ? 'trennen' : 'verbinden'}`} onPress={onPress} style={[styles.integrationAction, connected && styles.integrationActionConnected]}><Text style={[styles.integrationActionText, connected && styles.integrationActionTextConnected]}>{connected ? 'Aktiv' : 'Verbinden'}</Text></Pressable></View>;
}

