import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp, useConnect, useDevices } from '@/state/app-context';
import { colors } from '@/theme/colors';
import type { SensorStatus } from '@/trainers/bluetooth-sensor';
import type { DeviceKind } from '@/trainers/device-manager';
import { Icon, type IconName } from '@/ui/Icon';
import { Button, IconButton, Notice } from '@/ui/kit';
import { layout } from '@/ui/layout';

export const statusTexts: Record<SensorStatus, string> = { disconnected: 'Nicht verbunden', connecting: 'Wird verbunden …', reconnecting: 'Verbindung unterbrochen, neuer Versuch …', connected: 'Verbunden' };
const statusColors: Record<SensorStatus, string> = { disconnected: '#97a2ae', connecting: '#e08a00', reconnecting: '#e08a00', connected: colors.green };

export function StatusDot({ status }: { status: SensorStatus }) {
  return <View style={[sheet.dot, { backgroundColor: statusColors[status] }]} />;
}

/** Compact status in the header. Opens the device sheet. */
export function DeviceStatusButton() {
  const { openDevices } = useApp();
  const { trainer, heartRate } = useDevices();
  return <Pressable accessibilityRole="button" accessibilityLabel={`Geräte. Trainer: ${statusTexts[trainer.status]}. Pulsgurt: ${statusTexts[heartRate.status]}.`} onPress={openDevices} style={({ pressed }) => [sheet.status, pressed && layout.pressed]}>
    <StatusDot status={trainer.status} /><Text style={sheet.statusText}>Trainer</Text>
    <StatusDot status={heartRate.status} /><Text style={sheet.statusText}>Puls</Text>
  </Pressable>;
}

function DeviceRow({ kind, title, icon, name, status, value, hint }: { kind: DeviceKind; title: string; icon: IconName; name?: string; status: SensorStatus; value: string; hint?: string }) {
  const { devices } = useApp();
  const connect = useConnect();
  const isOff = status === 'disconnected';
  return <View style={sheet.device}>
    <View style={layout.row}>
      <Icon name={icon} size={26} />
      <View style={layout.grow}>
        <Text style={layout.title}>{!isOff && name ? name : title}</Text>
        <View style={sheet.stateLine}><StatusDot status={status} /><Text style={layout.muted}>{statusTexts[status]}{status === 'connected' ? ` · ${value}` : ''}</Text></View>
      </View>
      {isOff
        ? <Button label="Verbinden" variant="secondary" onPress={() => void connect(kind)} style={sheet.action} />
        : <Button label={status === 'connected' ? 'Trennen' : 'Abbrechen'} variant="quiet" onPress={() => devices.disconnect(kind)} />}
    </View>
    {hint ? <Text style={layout.muted}>{hint}</Text> : null}
  </View>;
}

export function DevicesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { available, metrics, trainer, heartRate } = useDevices();
  const abilities = [trainer.erg && 'Leistung (ERG)', trainer.simulation && 'Steigung'].filter(Boolean).join(' und ');
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={sheet.backdrop}>
      <Pressable accessibilityLabel="Geräte schließen" tabIndex={-1} onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={sheet.card}>
        <View style={layout.row}>
          <Text accessibilityRole="header" aria-level={2} style={[sheet.title, layout.grow]}>Geräte</Text>
          <IconButton icon="close" label="Schließen" onPress={onClose} />
        </View>
        {available ? null : <Notice tone="warning">Dieser Browser unterstützt kein Bluetooth. Öffne die App am PC oder auf Android in Chrome oder Edge.</Notice>}
        <DeviceRow kind="trainer" title="Trainer" icon="trainer" name={trainer.name} status={trainer.status} value={`${metrics.power} W`}
          hint={trainer.status === 'connected' ? (abilities ? `Die App steuert: ${abilities}.` : 'Dieser Trainer sendet Werte, lässt sich aber nicht steuern.') : 'Smarttrainer mit Bluetooth FTMS. Tritt kurz in die Pedale, damit er sichtbar wird.'} />
        <View style={layout.divider} />
        <DeviceRow kind="heartRate" title="Pulsgurt" icon="heart" name={heartRate.name} status={heartRate.status} value={metrics.heartRate ? `${metrics.heartRate} bpm` : 'kein Puls'}
          hint={heartRate.status !== 'connected' ? 'Optional. Nur Programme nach Herzfrequenz brauchen ihn.' : undefined} />
        <Text style={layout.muted}>Nach einem Verbindungsabbruch verbindet sich die App selbst wieder. Nach dem Neuladen der Seite wählst du die Geräte erneut aus.</Text>
      </View>
    </View>
  </Modal>;
}

const sheet = StyleSheet.create({
  dot: { width: 10, height: 10, borderRadius: 5 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  statusText: { color: colors.ink, fontSize: 14, fontWeight: '600', marginRight: 4 },
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(21, 34, 53, 0.5)' },
  card: { width: '100%', maxWidth: 560, gap: 16, padding: 20, paddingBottom: 32, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.card },
  title: { color: colors.ink, fontSize: 22, lineHeight: 28, fontWeight: '800' },
  device: { gap: 8 },
  stateLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  action: { minHeight: 44, paddingHorizontal: 16 },
});
