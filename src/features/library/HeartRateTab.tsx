import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { createZoneProgram, heartRatePrograms } from '@/domain/heart-rate-programs';
import { totalSeconds } from '@/domain/workout';
import { heartRateZones } from '@/domain/zones';
import { StartButton } from '@/features/ride/StartButton';
import { useApp } from '@/state/app-context';
import { colors, heartRateZoneColors } from '@/theme/colors';
import { HeartRateProfile } from '@/ui/charts';
import { formatDuration } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { Button, Chip, SectionTitle } from '@/ui/kit';
import { layout } from '@/ui/layout';

const durations = [20, 30, 45, 60, 90];

/** The app adjusts the trainer's power so that the heart rate stays in the chosen range. */
export function HeartRateTab() {
  const { data, navigate } = useApp();
  const { maxHeartRate } = data.settings;
  const [zoneId, setZoneId] = useState(2);
  const [minutes, setMinutes] = useState(45);
  const [programId, setProgramId] = useState<string | null>(null);
  const program = heartRatePrograms.find((item) => item.id === programId) ?? createZoneProgram(zoneId, minutes);
  const range = (low: number, high: number) => `${Math.round(low * maxHeartRate)}–${Math.round(high * maxHeartRate)} bpm`;

  return <View style={layout.fill}>
    <ScrollView style={layout.fill} contentContainerStyle={[layout.page, { paddingTop: 12 }]}>
      <View style={layout.section}>
        <Text style={layout.body}>Die App regelt die Leistung deines Trainers so, dass dein Puls im Zielbereich bleibt.</Text>
        <View style={layout.wrap}>
          <Text style={layout.muted}>Berechnet mit {maxHeartRate} bpm Maximalpuls.</Text>
          <Button label="Ändern" variant="quiet" onPress={() => navigate('settings')} />
        </View>
      </View>
      <View style={layout.section}>
        <SectionTitle>In einer Zone fahren</SectionTitle>
        <View accessibilityRole="radiogroup" accessibilityLabel="Pulszone" style={layout.list}>
          {heartRateZones.map((zone, index) => {
            const selected = programId === null && zone.id === zoneId;
            return <Pressable key={zone.id} accessibilityRole="radio" aria-checked={selected} onPress={() => { setZoneId(zone.id); setProgramId(null); }} style={({ pressed }) => [layout.listRow, index > 0 && layout.divider, pressed && layout.pressed]}>
              <View style={[tab.zone, { backgroundColor: heartRateZoneColors[zone.id - 1] }]} />
              <Text style={[layout.body, layout.grow, selected && tab.selected]}>Zone {zone.id}, {zone.name}</Text>
              <Text style={layout.number}>{range(zone.min, zone.max)}</Text>
              <View style={tab.check}>{selected ? <Icon name="check" size={20} /> : null}</View>
            </Pressable>;
          })}
        </View>
        <View style={layout.wrap}>{durations.map((value) => <Chip key={value} label={`${value} min`} selected={programId === null && minutes === value} onPress={() => { setMinutes(value); setProgramId(null); }} />)}</View>
      </View>
      <View style={layout.section}>
        <SectionTitle>Programme</SectionTitle>
        <View accessibilityRole="radiogroup" accessibilityLabel="Programm" style={layout.list}>
          {heartRatePrograms.map((item, index) => {
            const selected = item.id === programId;
            return <Pressable key={item.id} accessibilityRole="radio" aria-checked={selected} onPress={() => setProgramId(item.id)} style={({ pressed }) => [layout.listRow, index > 0 && layout.divider, pressed && layout.pressed]}>
              <View style={layout.grow}><Text style={[layout.body, selected && tab.selected]}>{item.title}</Text><Text style={layout.muted}>{item.description}</Text></View>
              <Text style={layout.number}>{formatDuration(totalSeconds(item.steps))}</Text>
              <View style={tab.check}>{selected ? <Icon name="check" size={20} /> : null}</View>
            </Pressable>;
          })}
        </View>
      </View>
    </ScrollView>
    <View style={layout.dock}>
      <View style={[layout.row, { justifyContent: 'space-between' }]}><Text style={layout.title}>{program.title}</Text><Text style={layout.muted}>{program.description.length < 24 ? program.description : formatDuration(totalSeconds(program.steps))}</Text></View>
      {program.steps.length > 1 ? <HeartRateProfile steps={program.steps} height={44} label={`Pulsprofil: ${program.title}`} /> : null}
      <StartButton plan={{ kind: 'heartRate', id: program.id, title: program.title, steps: program.steps }} label="Programm starten" />
    </View>
  </View>;
}

const tab = StyleSheet.create({
  zone: { width: 14, height: 28, borderRadius: 5 },
  selected: { fontWeight: '700' },
  check: { width: 20 },
});
