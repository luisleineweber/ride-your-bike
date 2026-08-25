import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { DeviceGlyph } from '@/ui/BikeGlyphs';
import { styles } from '@/ui/app-styles';

type DeviceKind = 'trainer' | 'heartRate';
type ConnectionState = 'idle' | 'searching' | 'connected' | 'not-found' | 'failed';

const deviceLabels: Record<DeviceKind, string> = { trainer: 'Trainer', heartRate: 'Herzfrequenzband' };

export function DeviceManagerScreen({ trainerConnected, heartRateConnected, trainerControlSupported = false, onToggleTrainer, onToggleHeartRate, onConnectTrainer, onConnectHeartRate, onClose }: {
  trainerConnected: boolean;
  heartRateConnected: boolean;
  trainerControlSupported?: boolean;
  onToggleTrainer: () => Promise<void>;
  onToggleHeartRate: () => void;
  onConnectTrainer: () => Promise<void>;
  onConnectHeartRate: () => Promise<void>;
  onClose: () => void;
}) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [connectionKind, setConnectionKind] = useState<DeviceKind>('trainer');
  const [connectionError, setConnectionError] = useState<string>();

  const connectDevice = async (kind: DeviceKind) => {
    setConnectionKind(kind);
    setConnectionError(undefined);
    setConnectionState('searching');
    try {
      if (kind === 'trainer') await onConnectTrainer();
      else await onConnectHeartRate();
      setConnectionState('connected');
    } catch (error) {
      if (error instanceof Error && error.name === 'NotFoundError') setConnectionState('not-found');
      else {
        setConnectionState('failed');
        setConnectionError(error instanceof Error ? error.message : undefined);
      }
    }
  };

  const connectionMessage = connectionState === 'searching'
    ? `Suche nach ${deviceLabels[connectionKind]} …`
    : connectionState === 'not-found'
      ? `Kein ${deviceLabels[connectionKind]} gefunden. Prüfe Bluetooth und versuche es erneut.`
      : connectionState === 'failed'
        ? connectionError ?? `Verbindung fehlgeschlagen. ${deviceLabels[connectionKind]} erneut verbinden.`
        : connectionState === 'connected'
          ? `${deviceLabels[connectionKind]} verbunden. Messwerte werden gelesen.`
          : '';

  return <View style={styles.deviceManager}>
    <View style={styles.deviceManagerHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geräte schließen" onPress={onClose} style={styles.backButton}><Text style={styles.backButtonText}>‹</Text></Pressable>
      <View style={styles.deviceManagerHeaderCopy}><Text style={styles.sheetEyebrow}>VERBINDUNGEN</Text><Text style={styles.deviceManagerTitle}>Geräte verwalten</Text></View>
      <View style={styles.headerSpacer} />
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.deviceManagerContent}>
      <Text style={styles.sheetIntro}>Verbinde Trainer und Herzfrequenzsensoren für synchrone Live-Werte.</Text>

      {connectionState !== 'idle' && <View accessibilityLiveRegion="polite" style={[styles.deviceFeedback, connectionState === 'failed' || connectionState === 'not-found' ? styles.deviceFeedbackError : connectionState === 'connected' ? styles.deviceFeedbackSuccess : styles.deviceFeedbackSearching]}>
        {connectionState === 'searching' ? <ActivityIndicator size="small" color={colors.blue} /> : <DeviceGlyph name={connectionState === 'failed' || connectionState === 'not-found' ? 'warning' : 'check'} size={22} color={connectionState === 'failed' || connectionState === 'not-found' ? colors.red : colors.green} />}
        <Text style={styles.deviceFeedbackText}>{connectionMessage}</Text>
      </View>}

      <Text style={styles.settingsSectionLabel}>VERBINDUNGEN</Text>
      <View style={styles.devicePanel}>
        <DeviceRow kind="trainer" title="Indoor-Trainer" subtitle="Bluetooth · FTMS" connected={trainerConnected} onPress={trainerConnected ? onToggleTrainer : () => void connectDevice('trainer')} />
        <DeviceRow kind="heartRate" title="Herzfrequenzband" subtitle="Bluetooth · Herzfrequenz" connected={heartRateConnected} onPress={heartRateConnected ? onToggleHeartRate : () => void connectDevice('heartRate')} />
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Bluetooth-Gerät verbinden" onPress={() => void connectDevice('trainer')} style={styles.deviceConnectButton}>
        <DeviceGlyph name="bluetooth" size={20} color={colors.accent} />
        <Text style={styles.deviceConnectButtonText}>Bluetooth-Gerät verbinden</Text>
      </Pressable>

      <View style={styles.deviceCapabilities}>
        <View style={styles.deviceCapabilitiesHeader}><DeviceGlyph name="info" size={18} color={colors.blue} /><Text style={styles.deviceCapabilitiesTitle}>Unterstützte Funktionen</Text></View>
        <CapabilityRow label="Messwerte lesen" enabled={trainerConnected || heartRateConnected} />
        <CapabilityRow label="ERG-Steuerung verfügbar" enabled={trainerConnected && trainerControlSupported} />
        <CapabilityRow label="Trainersteuerung" enabled={trainerConnected && trainerControlSupported} />
      </View>
      <Text style={styles.deviceInfoText}>Die App sucht erst, wenn du ein Gerät verbindest. Getrennte Geräte zeigen keine Live-Werte.</Text>
    </ScrollView>
  </View>;
}

function DeviceRow({ kind, title, subtitle, connected, onPress }: { kind: DeviceKind; title: string; subtitle: string; connected: boolean; onPress: () => void }) {
  return <View style={[styles.deviceRow, !connected && styles.deviceRowDisconnected]}>
    <View style={[styles.deviceIcon, kind === 'heartRate' && styles.deviceIconHeart]}><DeviceGlyph name={kind === 'trainer' ? 'trainer' : 'heart'} size={23} color={kind === 'heartRate' ? colors.red : colors.blue} /></View>
    <View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{subtitle}</Text><Text style={[styles.deviceStateText, connected ? styles.deviceStateConnected : styles.deviceStateDisconnected]}>{connected ? 'Verbunden' : `${title} getrennt, erneut verbinden`}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title} ${connected ? 'trennen' : 'verbinden'}`} onPress={onPress} style={[styles.deviceAction, connected && styles.deviceActionConnected]}><Text style={[styles.deviceActionText, connected && styles.deviceActionTextConnected]}>{connected ? 'Trennen' : 'Verbinden'}</Text></Pressable>
  </View>;
}

function CapabilityRow({ label, enabled }: { label: string; enabled: boolean }) {
  return <View style={styles.capabilityRow}><DeviceGlyph name={enabled ? 'check' : 'warning'} size={18} color={enabled ? colors.green : colors.warning} /><Text style={styles.capabilityText}>{label}</Text><Text style={[styles.capabilityState, enabled ? styles.capabilityStateEnabled : styles.capabilityStateDisabled]}>{enabled ? 'Verfügbar' : 'Nicht verfügbar'}</Text></View>;
}
