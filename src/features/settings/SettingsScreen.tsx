import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { powerZones } from '@/domain/zones';
import { settingLimits } from '@/profile/user-settings';
import { useApp } from '@/state/app-context';
import { saveTextFile } from '@/state/files';
import type { useStrava } from '@/state/use-strava';
import { colors, zoneColors } from '@/theme/colors';
import { useDialog } from '@/ui/Dialog';
import { Button, NumberField, ScreenHeader, SectionTitle, Segmented } from '@/ui/kit';
import { layout } from '@/ui/layout';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <View style={layout.section}><SectionTitle>{title}</SectionTitle><View style={layout.list}>{children}</View></View>;
}

function Row({ title, hint, first = false, children }: { title: string; hint?: string; first?: boolean; children: ReactNode }) {
  return <View style={[layout.listRow, !first && layout.divider]}>
    <View style={layout.grow}><Text style={layout.body}>{title}</Text>{hint ? <Text style={layout.muted}>{hint}</Text> : null}</View>
    {children}
  </View>;
}

export function SettingsScreen({ strava }: { strava: ReturnType<typeof useStrava> }) {
  const { data, openDevices } = useApp();
  const { settings, updateSettings } = data;
  const showDialog = useDialog();
  const toggle = (key: 'keepScreenAwake' | 'sounds', label: string) => <Switch accessibilityLabel={label} value={settings[key]} onValueChange={(value) => updateSettings({ [key]: value })} trackColor={{ true: colors.green, false: '#b4bfc9' }} thumbColor="#ffffff" {...{ activeThumbColor: '#ffffff' }} />;
  const reset = () => showDialog({
    title: 'Alle Daten löschen?',
    message: `${data.rides.length} Fahrten, Einstellungen, Favoriten und importierte Workouts werden von diesem Gerät gelöscht. Exportiere sie vorher, wenn du sie behalten willst.`,
    actions: [{ label: 'Alles löschen', variant: 'danger', onPress: () => { data.reset(); strava.disconnect(); } }, { label: 'Abbrechen', variant: 'secondary' }],
  });

  return <ScrollView style={layout.fill} contentContainerStyle={[layout.page, page.narrow]}>
    <ScreenHeader title="Einstellungen" />
    <Group title="Deine Werte">
      <Row first title="FTP" hint="Leistung, die du etwa eine Stunde hältst. Alle Wattziele hängen davon ab."><NumberField label="FTP" value={settings.ftp} unit="W" {...settingLimits.ftp} onCommit={(ftp) => updateSettings({ ftp })} /></Row>
      <Row title="Maximalpuls" hint="Bestimmt deine Pulszonen."><NumberField label="Maximalpuls" value={settings.maxHeartRate} unit="bpm" {...settingLimits.maxHeartRate} onCommit={(maxHeartRate) => updateSettings({ maxHeartRate })} /></Row>
      <Row title="Gewicht" hint="Bestimmt das virtuelle Tempo, vor allem bergauf."><NumberField label="Gewicht" value={settings.weightKg} unit="kg" {...settingLimits.weightKg} onCommit={(weightKg) => updateSettings({ weightKg })} /></Row>
    </Group>
    <Group title="Deine Leistungszonen">
      {powerZones.map((zone, index) => <View key={zone.id} style={[page.zoneRow, index > 0 && layout.divider]}>
        <View style={[page.zone, { backgroundColor: zoneColors[index] }]} />
        <Text style={[layout.body, layout.grow]}>Z{zone.id} {zone.name}</Text>
        <Text style={layout.number}>{zone.max === Infinity ? `ab ${Math.round(zone.min * settings.ftp)}` : `${Math.round(zone.min * settings.ftp)}–${Math.round(zone.max * settings.ftp) - 1}`} W</Text>
      </View>)}
    </Group>
    <Group title="Während der Fahrt">
      <Row first title="Display anlassen">{toggle('keepScreenAwake', 'Display anlassen')}</Row>
      <Row title="Signaltöne" hint="Kurz vor und bei jedem Intervallwechsel.">{toggle('sounds', 'Signaltöne')}</Row>
      <Row title="Entfernung"><View style={page.units}><Segmented label="Einheit für Entfernung" options={[{ value: 'km', label: 'km' }, { value: 'mi', label: 'Meilen' }]} value={settings.distanceUnit} onChange={(distanceUnit) => updateSettings({ distanceUnit })} /></View></Row>
    </Group>
    <Group title="Verbindungen">
      <Row first title="Trainer und Pulsgurt"><Button label="Öffnen" variant="quiet" onPress={openDevices} /></Row>
      <Row title="Strava" hint={strava.error ?? (strava.status === 'connected'
        ? 'Angemeldet. Die App lädt Fahrten noch nicht selbst hoch. Nutze die TCX-Datei aus dem Verlauf.'
        : 'Der automatische Upload fehlt noch. Du kannst jede Fahrt im Verlauf als TCX-Datei speichern und bei Strava hochladen.')}>
        <Button label={strava.status === 'connected' ? 'Abmelden' : strava.status === 'connecting' ? 'Verbinde …' : 'Anmelden'} variant="quiet" disabled={strava.status === 'connecting'} onPress={strava.status === 'connected' ? strava.disconnect : strava.connect} />
      </Row>
    </Group>
    <View style={layout.section}>
      <SectionTitle>Deine Daten</SectionTitle>
      <Text style={layout.muted}>Fahrten und Einstellungen liegen nur in diesem Browser. Wenn du seine Websitedaten löschst, sind sie weg. Sichere sie ab und zu als Datei.</Text>
      <View style={layout.wrap}>
        <Button label="Alles exportieren" icon="download" variant="secondary" onPress={() => void saveTextFile(`ride-your-bike-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', data.toJson())} />
        <Button label="Alle Daten löschen" icon="trash" variant="danger" onPress={reset} />
      </View>
    </View>
  </ScrollView>;
}

const page = StyleSheet.create({
  narrow: { maxWidth: 720 },
  zoneRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40, paddingHorizontal: 16 },
  zone: { width: 14, height: 20, borderRadius: 5 },
  units: { width: 170 },
});
