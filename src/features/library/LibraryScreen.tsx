import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { HeartRateTab } from '@/features/library/HeartRateTab';
import { RoutesTab } from '@/features/library/RoutesTab';
import { WorkoutsTab } from '@/features/library/WorkoutsTab';
import { useApp } from '@/state/app-context';
import { ScreenHeader, Segmented } from '@/ui/kit';
import { layout } from '@/ui/layout';

export type LibraryTab = 'workouts' | 'routes' | 'heart-rate';
const tabs: Array<{ value: LibraryTab; label: string }> = [{ value: 'workouts', label: 'Workouts' }, { value: 'routes', label: 'Routen' }, { value: 'heart-rate', label: 'Nach Puls' }];

export const LibraryScreen = memo(function LibraryScreen({ tab }: { tab: LibraryTab }) {
  const { navigate } = useApp();
  return <View style={layout.fill}>
    <View style={library.header}>
      <ScreenHeader title="Training" />
      <Segmented label="Art des Trainings" options={tabs} value={tab} onChange={navigate} />
    </View>
    {tab === 'workouts' ? <WorkoutsTab /> : tab === 'routes' ? <RoutesTab /> : <HeartRateTab />}
  </View>;
});

const library = StyleSheet.create({
  header: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 12 },
});
