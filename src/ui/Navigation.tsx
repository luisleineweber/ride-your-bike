import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Screen } from '@/state/use-router';
import { colors } from '@/theme/colors';
import { Icon, type IconName } from '@/ui/Icon';

const items: Array<{ screen: Screen; label: string; icon: IconName; includes: Screen[] }> = [
  { screen: 'home', label: 'Start', icon: 'home', includes: ['home'] },
  { screen: 'workouts', label: 'Training', icon: 'workouts', includes: ['workouts', 'routes', 'heart-rate', 'workout', 'route'] },
  { screen: 'history', label: 'Verlauf', icon: 'history', includes: ['history'] },
  { screen: 'settings', label: 'Einstellungen', icon: 'settings', includes: ['settings'] },
];

/** Bottom bar on phones, sidebar on wide screens. */
export function Navigation({ current, isWide, onNavigate }: { current: Screen; isWide: boolean; onNavigate: (screen: Screen) => void }) {
  return <View role="navigation" accessibilityLabel="Hauptnavigation" style={isWide ? nav.side : nav.bottom}>
    {isWide ? <Text style={nav.wordmark}>Ride{'\n'}Your Bike</Text> : null}
    {items.map((item) => {
      const active = item.includes.includes(current);
      return <Pressable key={item.screen} accessibilityRole="button" aria-current={active ? 'page' : undefined} onPress={() => onNavigate(item.screen)} style={({ pressed }) => [isWide ? nav.sideItem : nav.bottomItem, isWide && active && nav.sideItemActive, pressed && { opacity: 0.6 }]}>
        <Icon name={item.icon} color={active ? colors.ink : colors.muted} />
        <Text style={[isWide ? nav.sideLabel : nav.bottomLabel, active && nav.labelActive]}>{item.label}</Text>
        {!isWide && active ? <View style={nav.indicator} /> : null}
      </Pressable>;
    })}
  </View>;
}

const nav = StyleSheet.create({
  bottom: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  bottomItem: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
  bottomLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  indicator: { position: 'absolute', top: 0, width: 36, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: colors.ink },
  side: { width: 216, gap: 4, padding: 16, borderRightWidth: 1, borderRightColor: colors.border, backgroundColor: colors.card },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: 12 },
  sideItemActive: { backgroundColor: colors.sunken },
  sideLabel: { color: colors.muted, fontSize: 16, fontWeight: '600' },
  labelActive: { color: colors.ink, fontWeight: '700' },
  wordmark: { color: colors.ink, fontSize: 24, lineHeight: 26, fontStyle: 'italic', fontWeight: '900', letterSpacing: -0.8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 24 },
});
