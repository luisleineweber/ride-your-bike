import { Pressable, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { NavigationIcon, type NavigationIconName } from '@/ui/NavigationIcon';
import { styles } from '@/ui/app-styles';

export type Tab = 'home' | 'workouts' | 'history' | 'more' | 'player';

export function BottomNav({ activeTab, onChange, hidden = false, variant = 'bottom' }: { activeTab: Tab; onChange: (tab: Tab) => void; hidden?: boolean; variant?: 'bottom' | 'sidebar' }) {
  if (hidden) return null;

  const items: Array<{ tab: Tab; icon: NavigationIconName; label: string; hint: string }> = [
    { tab: 'home', icon: 'home', label: 'Start', hint: 'Startseite öffnen' },
    { tab: 'workouts', icon: 'workouts', label: 'Workouts', hint: 'Workout-Auswahl öffnen' },
    { tab: 'player', icon: 'player', label: 'Fahrt', hint: 'Workout-Player öffnen' },
    { tab: 'history', icon: 'history', label: 'Verlauf', hint: 'Abgeschlossene Fahrten öffnen' },
    { tab: 'more', icon: 'more', label: 'Mehr', hint: 'Weitere Einstellungen öffnen' },
  ];

  const isSidebar = variant === 'sidebar';

  return <View accessibilityRole="tablist" style={[styles.bottomNav, isSidebar && styles.sidebarNav]}>{items.map((item) => {
    const selected = activeTab === item.tab;
    return <Pressable key={item.tab} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={`${item.label}${selected ? ', ausgewählt' : ''}`} accessibilityHint={item.hint} onPress={() => onChange(item.tab)} style={({ pressed }) => [styles.navItem, isSidebar && styles.sidebarNavItem, selected && styles.navItemActive, pressed && styles.navItemPressed]}>
      <View style={[styles.navIconWrap, isSidebar && styles.sidebarNavIconWrap, selected && styles.navIconWrapActive]}><NavigationIcon name={item.icon} color={selected ? colors.blue : colors.muted} /></View>
      <Text style={[styles.navLabel, selected && styles.navLabelActive]}>{item.label}</Text>
      {selected && <View style={styles.navActiveMarker} accessibilityElementsHidden />}
    </Pressable>;
  })}</View>;
}
