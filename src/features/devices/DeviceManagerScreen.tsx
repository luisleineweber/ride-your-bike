import { Pressable, ScrollView, Text, View } from 'react-native';
import { styles } from '@/ui/app-styles';
function DeviceRow({ icon, title, subtitle, connected, onPress, heart = false }: { icon: string; title: string; subtitle: string; connected: boolean; onPress: () => void; heart?: boolean }) {
  return <View style={styles.deviceRow}><View style={[styles.deviceIcon, heart && styles.deviceIconHeart]}><Text style={[styles.deviceIconText, heart && styles.metricred]}>{icon}</Text></View><View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{subtitle}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`${title} ${connected ? 'trennen' : 'verbinden'}`} onPress={onPress} style={[styles.deviceAction, connected && styles.deviceActionConnected]}><Text style={[styles.deviceActionText, connected && styles.deviceActionTextConnected]}>{connected ? 'Verbunden' : 'Verbinden'}</Text></Pressable></View>;
}

export function DeviceManagerScreen({ trainerConnected, heartRateConnected, onToggleTrainer, onToggleHeartRate, onClose }: { trainerConnected: boolean; heartRateConnected: boolean; onToggleTrainer: () => void; onToggleHeartRate: () => void; onClose: () => void }) {
  const reconnectTrainer = () => { if (!trainerConnected) onToggleTrainer(); };
  const reconnectHeartRate = () => { if (!heartRateConnected) onToggleHeartRate(); };

  return <View style={styles.deviceManager}>
    <View style={styles.deviceManagerHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geräte schließen" onPress={onClose} style={styles.backButton}><Text style={styles.backButtonText}>‹</Text></Pressable>
      <View style={styles.deviceManagerHeaderCopy}><Text style={styles.sheetEyebrow}>VERBINDUNGEN</Text><Text style={styles.deviceManagerTitle}>Geräte verwalten</Text></View>
      <View style={styles.headerSpacer} />
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.deviceManagerContent}>
      <Text style={styles.sheetIntro}>Verbinde Trainer und Herzfrequenzsensoren für synchrone Live-Werte. Aktive Geräte bleiben beim nächsten Training schnell erreichbar.</Text>
      <Text style={styles.settingsSectionLabel}>AKTIVE VERBINDUNGEN</Text>
      <View style={styles.devicePanel}>
        <DeviceRow icon="⌁" title="Indoor-Trainer" subtitle="Wahoo KICKR CORE · FTMS" connected={trainerConnected} onPress={onToggleTrainer} />
        <DeviceRow icon="♥" title="Herzfrequenzband" subtitle="Polar H10 · Bluetooth" connected={heartRateConnected} onPress={onToggleHeartRate} heart />
      </View>
      <Pressable accessibilityRole="button" onPress={reconnectTrainer} style={styles.deviceConnectButton}><Text style={styles.deviceConnectButtonText}>+ Neues Gerät verbinden</Text></Pressable>
      <View style={styles.deviceHistorySection}>
        <View style={styles.settingsSectionHeader}><View><Text style={styles.settingsSectionTitle}>Zuletzt verwendet</Text><Text style={styles.settingsSectionHint}>Verbindungen wieder aufnehmen</Text></View></View>
        <View style={styles.deviceHistoryPanel}>
          <DeviceHistoryRow icon="♥" title="Garmin HRM-Dual" meta="vor 2 Tagen" onPress={reconnectHeartRate} />
          <DeviceHistoryRow icon="⌁" title="Elite Suito" meta="letzte Woche" onPress={reconnectTrainer} />
        </View>
      </View>
      <View style={styles.deviceInfo}><Text style={styles.deviceInfoIcon}>i</Text><Text style={styles.deviceInfoText}>Geräte werden erst nach deiner Auswahl verbunden. Die App sucht nicht dauerhaft im Hintergrund.</Text></View>
    </ScrollView>
  </View>;
}

function DeviceHistoryRow({ icon, title, meta, onPress }: { icon: string; title: string; meta: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.deviceHistoryRow}><View style={styles.deviceHistoryIcon}><Text style={styles.deviceHistoryIconText}>{icon}</Text></View><View style={styles.deviceCopy}><Text style={styles.deviceTitle}>{title}</Text><Text style={styles.deviceSubtitle}>{meta}</Text></View><Text style={styles.chevron}>›</Text></Pressable>;
}

