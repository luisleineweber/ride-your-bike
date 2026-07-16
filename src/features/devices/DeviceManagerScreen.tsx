import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { DeviceGlyph } from '@/ui/BikeGlyphs';
import { styles } from '@/ui/app-styles';

type DeviceKind = 'trainer' | 'heartRate';
type ConnectionState = 'idle' | 'searching' | 'connected' | 'not-found' | 'failed' | 'battery-low';

type BluetoothDeviceLike = {
  name?: string;
  gatt?: { connect: () => Promise<unknown> };
};

type BluetoothLike = {
  requestDevice: (options: { filters: Array<{ services: string[] }>; optionalServices?: string[] }) => Promise<BluetoothDeviceLike>;
};

const recentDevices: Array<{ kind: DeviceKind; name: string; meta: string; batteryLow?: boolean }> = [
  { kind: 'heartRate', name: 'Garmin HRM-Dual', meta: 'Vor 2 Tagen · Batterie 18 %', batteryLow: true },
  { kind: 'trainer', name: 'Elite Suito', meta: 'Letzte Woche · FTMS' },
];

const deviceLabels: Record<DeviceKind, string> = { trainer: 'Trainer', heartRate: 'Herzfrequenzband' };

function getBluetooth(): BluetoothLike | undefined {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { bluetooth?: BluetoothLike }).bluetooth;
}

export function DeviceManagerScreen({ trainerConnected, heartRateConnected, onToggleTrainer, onToggleHeartRate, onConnectTrainer, onConnectHeartRate, onClose }: {
  trainerConnected: boolean;
  heartRateConnected: boolean;
  onToggleTrainer: () => Promise<void>;
  onToggleHeartRate: () => void;
  onConnectTrainer?: (deviceName?: string) => Promise<void>;
  onConnectHeartRate?: (deviceName?: string) => Promise<void>;
  onClose: () => void;
}) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [connectionKind, setConnectionKind] = useState<DeviceKind>('trainer');
  const [connectionName, setConnectionName] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerKind, setPickerKind] = useState<DeviceKind>('trainer');

  const connectSelected = async (kind: DeviceKind, name?: string, batteryLow = false) => {
    setConnectionKind(kind);
    setConnectionName(name || deviceLabels[kind]);
    setConnectionState('searching');
    try {
      if (kind === 'trainer') {
        if (onConnectTrainer) await onConnectTrainer(name);
        else if (!trainerConnected) await onToggleTrainer();
      } else if (onConnectHeartRate) {
        await onConnectHeartRate(name);
      } else if (!heartRateConnected) {
        onToggleHeartRate();
      }
      setConnectionState(batteryLow ? 'battery-low' : 'connected');
    } catch {
      setConnectionState('failed');
    }
  };

  const openBluetoothPicker = async (kind: DeviceKind) => {
    setConnectionKind(kind);
    setConnectionName(deviceLabels[kind]);
    const bluetooth = getBluetooth();
    if (!bluetooth) {
      setPickerKind(kind);
      setPickerVisible(true);
      return;
    }

    setConnectionState('searching');
    try {
      const service = kind === 'trainer' ? 'fitness_machine' : 'heart_rate';
      const device = await bluetooth.requestDevice({ filters: [{ services: [service] }], optionalServices: [service] });
      const name = device.name || deviceLabels[kind];
      if (device.gatt) await device.gatt.connect();
      await connectSelected(kind, name);
    } catch (error) {
      if (error instanceof Error && error.name === 'NotFoundError') setConnectionState('not-found');
      else setConnectionState('failed');
    }
  };

  const connectionMessage = connectionState === 'searching'
    ? `Suche nach ${deviceLabels[connectionKind]} …`
    : connectionState === 'not-found'
      ? `Kein ${deviceLabels[connectionKind]} gefunden. Prüfe Bluetooth und versuche es erneut.`
      : connectionState === 'failed'
        ? `Verbindung fehlgeschlagen. ${deviceLabels[connectionKind]} getrennt, erneut verbinden.`
        : connectionState === 'battery-low'
          ? `${connectionName} verbunden, Batterie schwach (18 %).`
          : connectionState === 'connected'
            ? `${connectionName} verbunden. Messwerte werden gelesen.`
            : '';

  return <View style={styles.deviceManager}>
    <View style={styles.deviceManagerHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geräte schließen" onPress={onClose} style={styles.backButton}><Text style={styles.backButtonText}>‹</Text></Pressable>
      <View style={styles.deviceManagerHeaderCopy}><Text style={styles.sheetEyebrow}>VERBINDUNGEN</Text><Text style={styles.deviceManagerTitle}>Geräte verwalten</Text></View>
      <View style={styles.headerSpacer} />
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.deviceManagerContent}>
      <Text style={styles.sheetIntro}>Verbinde Trainer und Herzfrequenzsensoren für synchrone Live-Werte.</Text>

      {connectionState !== 'idle' && <View accessibilityLiveRegion="polite" style={[styles.deviceFeedback, connectionState === 'failed' || connectionState === 'not-found' ? styles.deviceFeedbackError : connectionState === 'battery-low' ? styles.deviceFeedbackWarning : connectionState === 'connected' ? styles.deviceFeedbackSuccess : styles.deviceFeedbackSearching]}>
        {connectionState === 'searching' ? <ActivityIndicator size="small" color={colors.blue} /> : <DeviceGlyph name={connectionState === 'failed' || connectionState === 'not-found' ? 'warning' : connectionState === 'battery-low' ? 'battery' : 'check'} size={22} color={connectionState === 'failed' || connectionState === 'not-found' ? colors.red : connectionState === 'battery-low' ? colors.warning : colors.green} />}
        <Text style={styles.deviceFeedbackText}>{connectionMessage}</Text>
      </View>}

      <Text style={styles.settingsSectionLabel}>AKTIVE VERBINDUNGEN</Text>
      <View style={styles.devicePanel}>
        <DeviceRow kind="trainer" title="Indoor-Trainer" subtitle="Wahoo KICKR CORE · FTMS" connected={trainerConnected} onPress={trainerConnected ? onToggleTrainer : () => void openBluetoothPicker('trainer')} />
        <DeviceRow kind="heartRate" title="Herzfrequenzband" subtitle="Polar H10 · Bluetooth" connected={heartRateConnected} onPress={heartRateConnected ? onToggleHeartRate : () => void openBluetoothPicker('heartRate')} />
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Neues Bluetooth-Gerät verbinden" onPress={() => void openBluetoothPicker('trainer')} style={styles.deviceConnectButton}>
        <DeviceGlyph name="bluetooth" size={20} color={colors.accent} />
        <Text style={styles.deviceConnectButtonText}>Neues Gerät per Bluetooth verbinden</Text>
      </Pressable>

      <View style={styles.deviceHistorySection}>
        <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Zuletzt verwendet</Text><Text style={styles.settingsSectionHint}>Erneut verbinden, ohne die aktive Auswahl zu ändern</Text></View></View>
        <View style={styles.deviceHistoryPanel}>
          {recentDevices.map((device) => <DeviceHistoryRow key={device.name} kind={device.kind} title={device.name} meta={device.meta} batteryLow={device.batteryLow} loading={connectionState === 'searching' && connectionName === device.name} onPress={() => void connectSelected(device.kind, device.name, device.batteryLow)} />)}
        </View>
      </View>

      <View style={styles.deviceCapabilities}>
        <View style={styles.deviceCapabilitiesHeader}><DeviceGlyph name="info" size={18} color={colors.blue} /><Text style={styles.deviceCapabilitiesTitle}>Unterstützte Funktionen</Text></View>
        <CapabilityRow label="Messwerte lesen" enabled />
        <CapabilityRow label="ERG-Steuerung verfügbar" enabled />
        <CapabilityRow label="Widerstand steuern" enabled />
      </View>
      <Text style={styles.deviceInfoText}>Die App sucht nur nach deiner Aktion. Wenn der Trainer getrennt ist, bleiben Live-Metriken auf der Startseite sichtbar, aber als nicht verfügbar markiert.</Text>
    </ScrollView>

    <Modal visible={pickerVisible} transparent animationType="slide" onRequestClose={() => setPickerVisible(false)}>
      <View style={styles.devicePickerBackdrop}><Pressable style={styles.devicePickerDismiss} onPress={() => setPickerVisible(false)} /><View style={styles.devicePickerSheet}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetEyebrow}>BLUETOOTH-AUSWAHL</Text>
        <Text style={styles.devicePickerTitle}>{deviceLabels[pickerKind]} auswählen</Text>
        <Text style={styles.devicePickerIntro}>Wähle ein Gerät in Reichweite. Es wird erst danach verbunden.</Text>
        <PickerOption kind={pickerKind} name={pickerKind === 'trainer' ? 'Wahoo KICKR CORE' : 'Polar H10'} meta={pickerKind === 'trainer' ? 'FTMS · Messwerte + ERG' : 'Herzfrequenz · Bluetooth'} onPress={() => { setPickerVisible(false); void connectSelected(pickerKind, pickerKind === 'trainer' ? 'Wahoo KICKR CORE' : 'Polar H10'); }} />
        <PickerOption kind={pickerKind} name={pickerKind === 'trainer' ? 'Elite Suito' : 'Garmin HRM-Dual'} meta={pickerKind === 'trainer' ? 'FTMS · Messwerte' : 'Herzfrequenz · Batterie 18 %'} batteryLow={pickerKind === 'heartRate'} onPress={() => { setPickerVisible(false); void connectSelected(pickerKind, pickerKind === 'trainer' ? 'Elite Suito' : 'Garmin HRM-Dual', pickerKind === 'heartRate'); }} />
        <Pressable accessibilityRole="button" onPress={() => setPickerVisible(false)} style={styles.devicePickerCancel}><Text style={styles.devicePickerCancelText}>Abbrechen</Text></Pressable>
      </View></View>
    </Modal>
  </View>;
}

function DeviceRow({ kind, title, subtitle, connected, onPress }: { kind: DeviceKind; title: string; subtitle: string; connected: boolean; onPress: () => void }) {
  return <View style={[styles.deviceRow, !connected && styles.deviceRowDisconnected]}>
    <View style={[styles.deviceIcon, kind === 'heartRate' && styles.deviceIconHeart]}><DeviceGlyph name={kind === 'trainer' ? 'trainer' : 'heart'} size={23} color={kind === 'heartRate' ? colors.red : colors.blue} /></View>
    <View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{subtitle}</Text><Text style={[styles.deviceStateText, connected ? styles.deviceStateConnected : styles.deviceStateDisconnected]}>{connected ? 'Verbunden' : `${title} getrennt, erneut verbinden`}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title} ${connected ? 'trennen' : 'verbinden'}`} onPress={onPress} style={[styles.deviceAction, connected && styles.deviceActionConnected]}><Text style={[styles.deviceActionText, connected && styles.deviceActionTextConnected]}>{connected ? 'Trennen' : 'Verbinden'}</Text></Pressable>
  </View>;
}

function DeviceHistoryRow({ kind, title, meta, batteryLow, loading, onPress }: { kind: DeviceKind; title: string; meta: string; batteryLow?: boolean; loading: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title} erneut verbinden`} onPress={onPress} style={styles.deviceHistoryRow}>
    <View style={[styles.deviceHistoryIcon, kind === 'heartRate' && styles.deviceHistoryIconHeart]}><DeviceGlyph name={kind === 'trainer' ? 'trainer' : 'heart'} size={20} color={kind === 'heartRate' ? colors.red : colors.blue} /></View>
    <View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{meta}</Text><Text style={styles.deviceReconnectHint}>{loading ? 'Verbindung wird hergestellt …' : 'Erneut verbinden'}</Text></View>
    {loading ? <ActivityIndicator size="small" color={colors.blue} /> : batteryLow ? <DeviceGlyph name="battery" size={20} color={colors.warning} /> : <DeviceGlyph name="chevron" size={20} color={colors.muted} />}
  </Pressable>;
}

function PickerOption({ kind, name, meta, batteryLow, onPress }: { kind: DeviceKind; name: string; meta: string; batteryLow?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${name} auswählen`} onPress={onPress} style={styles.devicePickerOption}><View style={[styles.deviceHistoryIcon, kind === 'heartRate' && styles.deviceHistoryIconHeart]}><DeviceGlyph name={kind === 'trainer' ? 'trainer' : 'heart'} size={20} color={kind === 'heartRate' ? colors.red : colors.blue} /></View><View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{name}</Text><Text style={styles.deviceSubtitle}>{meta}</Text></View>{batteryLow && <DeviceGlyph name="battery" size={20} color={colors.warning} />}<DeviceGlyph name="chevron" size={20} color={colors.muted} /></Pressable>;
}

function CapabilityRow({ label, enabled }: { label: string; enabled: boolean }) {
  return <View style={styles.capabilityRow}><DeviceGlyph name={enabled ? 'check' : 'warning'} size={18} color={enabled ? colors.green : colors.warning} /><Text style={styles.capabilityText}>{label}</Text><Text style={[styles.capabilityState, enabled ? styles.capabilityStateEnabled : styles.capabilityStateDisabled]}>{enabled ? 'Verfügbar' : 'Nicht verfügbar'}</Text></View>;
}
