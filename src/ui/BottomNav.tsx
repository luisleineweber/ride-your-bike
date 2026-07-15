import { Pressable, Text, View } from 'react-native';
import { styles } from '@/ui/app-styles';

export type Tab = 'home' | 'workouts' | 'history' | 'more';

export function BottomNav({ activeTab, onChange }: { activeTab: Tab; onChange: (tab: Tab) => void }) {
  const items: Array<{ tab: Tab; icon: string; label: string }> = [{ tab: 'home', icon: '⌂', label: 'Start' }, { tab: 'workouts', icon: '♟', label: 'Workouts' }, { tab: 'history', icon: '◷', label: 'Verlauf' }, { tab: 'more', icon: '•••', label: 'Mehr' }];
  return <View style={styles.bottomNav}>{items.map((item) => <Pressable key={item.tab} accessibilityRole="tab" accessibilityState={{ selected: activeTab === item.tab }} accessibilityLabel={item.label} onPress={() => onChange(item.tab)} style={styles.navItem}><Text style={[styles.navIcon, activeTab === item.tab && styles.navActive]}>{item.icon}</Text><Text style={[styles.navLabel, activeTab === item.tab && styles.navActive]}>{item.label}</Text></Pressable>)}</View>;
}
