import { memo, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { focusLabels, type Focus, type Workout } from '@/domain/workout';
import { useApp } from '@/state/app-context';
import { canPickFiles, pickTextFiles } from '@/state/files';
import { colors } from '@/theme/colors';
import { WorkoutProfile } from '@/ui/charts';
import { useDialog } from '@/ui/Dialog';
import { formatDuration } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { Button, Chip, Difficulty, IconButton } from '@/ui/kit';
import { layout, useIsWide } from '@/ui/layout';

const durations = [
  { label: 'bis 35 min', min: 0, max: 36 },
  { label: '36–50 min', min: 36, max: 51 },
  { label: '51–75 min', min: 51, max: 76 },
  { label: 'ab 76 min', min: 76, max: Infinity },
];
const sortOrders = [
  { label: 'Dauer', compare: (a: Workout, b: Workout) => a.seconds - b.seconds },
  { label: 'Belastung', compare: (a: Workout, b: Workout) => a.tss - b.tss },
  { label: 'Schwierigkeit', compare: (a: Workout, b: Workout) => a.difficulty - b.difficulty || a.tss - b.tss },
];
type Filter = Focus | 'all' | 'favorites' | 'imported';

export function WorkoutsTab() {
  const { data, navigate } = useApp();
  const { workouts, favorites, toggleFavorite, importWorkouts } = data;
  const showDialog = useDialog();
  const isWide = useIsWide();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [duration, setDuration] = useState<number | null>(null);
  const [sort, setSort] = useState(0);
  const hasImports = workouts.some((workout) => workout.origin === 'imported');
  const filters: Array<{ value: Filter; label: string }> = [
    { value: 'all', label: 'Alle' },
    { value: 'favorites', label: 'Favoriten' },
    ...(hasImports ? [{ value: 'imported' as const, label: 'Importiert' }] : []),
    ...(Object.keys(focusLabels) as Focus[]).map((value) => ({ value, label: focusLabels[value] })),
  ];

  const results = useMemo(() => {
    const words = query.toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
    const range = duration === null ? null : durations[duration];
    return workouts.filter((workout) => {
      if (filter === 'favorites' && !favorites.includes(workout.id)) return false;
      if (filter === 'imported' && workout.origin !== 'imported') return false;
      if (filter in focusLabels && workout.focus !== filter) return false;
      const minutes = Math.round(workout.seconds / 60);
      if (range && (minutes < range.min || minutes >= range.max)) return false;
      const text = `${workout.title} ${workout.summary} ${focusLabels[workout.focus]} ${minutes} min`.toLocaleLowerCase('de');
      return words.every((word) => text.includes(word));
    }).sort(sortOrders[sort].compare);
  }, [workouts, favorites, query, filter, duration, sort]);

  const importFiles = async () => {
    const files = await pickTextFiles('.zwo');
    if (!files.length) return;
    const { added, messages } = importWorkouts(files);
    if (added.length === 1 && !messages.length) navigate('workout', added[0].id);
    else showDialog({ title: added.length ? `${added.length} ${added.length === 1 ? 'Workout' : 'Workouts'} importiert` : 'Import nicht möglich', message: messages.join('\n') || 'Du findest sie unter „Importiert“.' });
    if (added.length) setFilter('imported');
  };
  const clear = () => {
    setQuery('');
    setFilter('all');
    setDuration(null);
  };

  return <View style={layout.fill}>
    <View style={tab.controls}>
      <View style={layout.row}>
        <View style={tab.search}>
          <Icon name="search" size={20} color={colors.muted} />
          <TextInput accessibilityLabel="Workouts suchen" placeholder={isWide ? 'Suchen, zum Beispiel 4 × 8 min' : 'Suchen'} placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} style={tab.input} />
          {query ? <IconButton icon="close" label="Suche leeren" onPress={() => setQuery('')} /> : null}
        </View>
        {canPickFiles ? <Button label={isWide ? '.zwo importieren' : 'Import'} icon="upload" variant="secondary" onPress={() => void importFiles()} style={tab.import} /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tab.chips} style={tab.chipScroll}>
        {filters.map((item) => <Chip key={item.value} label={item.label} selected={filter === item.value} onPress={() => setFilter(item.value)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tab.chips} style={tab.chipScroll}>
        {durations.map((item, index) => <Chip key={item.label} label={item.label} selected={duration === index} onPress={() => setDuration(duration === index ? null : index)} />)}
      </ScrollView>
      <View style={tab.summary}>
        <Text accessibilityLiveRegion="polite" style={layout.muted}>{results.length} {results.length === 1 ? 'Workout' : 'Workouts'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Sortiert nach ${sortOrders[sort].label}. Sortierung ändern`} onPress={() => setSort((sort + 1) % sortOrders.length)} style={tab.sort}>
          <Text style={tab.sortText}>Sortiert nach {sortOrders[sort].label}</Text>
        </Pressable>
      </View>
    </View>
    <FlatList
      data={results}
      keyExtractor={(workout) => workout.id}
      renderItem={({ item }) => <WorkoutRow workout={item} isWide={isWide} isFavorite={favorites.includes(item.id)} onOpen={navigate} onToggleFavorite={toggleFavorite} />}
      initialNumToRender={10}
      windowSize={7}
      style={layout.fill}
      contentContainerStyle={tab.list}
      ListEmptyComponent={<View style={tab.empty}>
        <Text style={layout.title}>{filter === 'favorites' && !favorites.length ? 'Noch keine Favoriten' : 'Kein passendes Workout'}</Text>
        <Text style={[layout.muted, { textAlign: 'center' }]}>{filter === 'favorites' && !favorites.length ? 'Tippe bei einem Workout auf den Stern, um es hier zu sammeln.' : 'Ändere die Suche oder nimm einen Filter weg.'}</Text>
        <Button label="Alle anzeigen" variant="secondary" onPress={clear} />
      </View>}
    />
  </View>;
}

type RowProps = { workout: Workout; isWide: boolean; isFavorite: boolean; onOpen: (screen: 'workout', id: string) => void; onToggleFavorite: (id: string) => void };

const WorkoutRow = memo(function WorkoutRow({ workout, isWide, isFavorite, onOpen, onToggleFavorite }: RowProps) {
  const profile = <WorkoutProfile steps={workout.steps} height={isWide ? 56 : 44} label={`Leistungsprofil: ${workout.summary}`} />;
  return <View style={tab.row}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${workout.title}, ${workout.summary}, ${formatDuration(workout.seconds)}, ${workout.tss} TSS, Schwierigkeit ${workout.difficulty} von 5`} onPress={() => onOpen('workout', workout.id)} style={({ pressed }) => [tab.rowMain, isWide && tab.rowMainWide, pressed && { opacity: 0.65 }]}>
      <View style={isWide ? layout.grow : undefined}>
        <Text numberOfLines={1} style={layout.title}>{workout.title}</Text>
        <Text numberOfLines={1} style={layout.muted}>{workout.summary}</Text>
        <View style={tab.facts}><Text style={layout.number}>{formatDuration(workout.seconds)} · {workout.tss} TSS</Text><Difficulty value={workout.difficulty} /></View>
      </View>
      <View style={isWide ? layout.grow : undefined}>{profile}</View>
    </Pressable>
    <IconButton icon={isFavorite ? 'starFilled' : 'star'} label={isFavorite ? `${workout.title} aus Favoriten entfernen` : `${workout.title} zu Favoriten hinzufügen`} color={isFavorite ? colors.ink : colors.muted} selected={isFavorite} onPress={() => onToggleFavorite(workout.id)} />
  </View>;
});

const tab = StyleSheet.create({
  controls: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 12 },
  search: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingLeft: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  input: { flex: 1, minWidth: 0, minHeight: 46, color: colors.ink, fontSize: 16 },
  import: { minHeight: 48, paddingHorizontal: 14 },
  chipScroll: { flexGrow: 0, marginHorizontal: -20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sort: { minHeight: 44, justifyContent: 'center' },
  sortText: { color: colors.blue, fontSize: 14, fontWeight: '600' },
  list: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 32, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, paddingLeft: 16, paddingRight: 6, paddingVertical: 14, borderRadius: 16, backgroundColor: colors.card },
  rowMain: { flex: 1, minWidth: 0, gap: 10 },
  rowMainWide: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 48 },
});
