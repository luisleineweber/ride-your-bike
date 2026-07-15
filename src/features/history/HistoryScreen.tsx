import { Text, View } from 'react-native';
import { styles } from '@/ui/app-styles';
export function CatalogRow({ title, meta, color }: { title: string; meta: string; color: 'blue' | 'green' | 'red' }) {
  return <View style={styles.catalogRow}><View style={[styles.catalogDot, color === 'blue' ? styles.graphBlue : color === 'green' ? styles.graphGreen : styles.graphRed]} /><View style={styles.catalogCopy}><Text style={styles.catalogTitle}>{title}</Text><Text style={styles.catalogMeta}>{meta}</Text></View><Text style={styles.chevron}>›</Text></View>;
}

export function HistoryScreen() {
  return <View style={styles.placeholderScreen}><Text style={styles.screenEyebrow}>VERLAUF</Text><Text style={styles.screenTitle}>Deine letzten Fahrten</Text><View style={styles.historySummary}><View><Text style={styles.summaryValue}>4:20 h</Text><Text style={styles.summaryLabel}>diese Woche</Text></View><View><Text style={styles.summaryValue}>182 W</Text><Text style={styles.summaryLabel}>Ø Leistung</Text></View><View><Text style={styles.summaryValue}>3</Text><Text style={styles.summaryLabel}>Workouts</Text></View></View><View style={styles.catalogList}><CatalogRow title="Base Builder" meta="Heute · 42 min · 168 W Ø" color="blue" /><CatalogRow title="Freie Fahrt" meta="Gestern · 38 min · 154 W Ø" color="green" /></View></View>;
}

