import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { routeFacts } from '@/domain/physics';
import { routeTemplates, type RouteTemplate } from '@/features/routes/route-picker-data';
import { useApp } from '@/state/app-context';
import { colors } from '@/theme/colors';
import { ElevationChart } from '@/ui/charts';
import { formatDistance, formatGrade } from '@/ui/format';
import { Chip } from '@/ui/kit';
import { layout } from '@/ui/layout';

const routes = routeTemplates.map((route) => ({ route, facts: routeFacts(route.profile) }));
const orders = [
  { label: 'Kürzeste zuerst', sorted: [...routes].sort((a, b) => a.facts.distanceKm - b.facts.distanceKm) },
  { label: 'Flachste zuerst', sorted: [...routes].sort((a, b) => a.facts.climbMeters / a.facts.distanceKm - b.facts.climbMeters / b.facts.distanceKm) },
  { label: 'Meiste Höhenmeter', sorted: [...routes].sort((a, b) => b.facts.climbMeters - a.facts.climbMeters) },
];

export function RoutesTab() {
  const [order, setOrder] = useState(0);
  return <FlatList
    data={orders[order].sorted}
    keyExtractor={({ route }) => route.id}
    style={layout.fill}
    contentContainerStyle={tab.list}
    ListHeaderComponent={<View style={layout.wrap}>{orders.map((item, index) => <Chip key={item.label} label={item.label} selected={index === order} onPress={() => setOrder(index)} />)}</View>}
    renderItem={({ item }) => <RouteRow {...item} />}
  />;
}

function RouteRow({ route, facts }: { route: RouteTemplate; facts: ReturnType<typeof routeFacts> }) {
  const { data, navigate } = useApp();
  const distance = formatDistance(facts.distanceKm, data.settings.distanceUnit);
  const summary = `${distance.value} ${distance.unit} · ${facts.climbMeters} Höhenmeter · bis ${formatGrade(facts.maxGrade)}`;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${route.name}, ${route.region}, ${summary}`} onPress={() => navigate('route', route.id)} style={({ pressed }) => [tab.row, pressed && { opacity: 0.65 }]}>
    <View>
      <Text style={layout.title}>{route.name}</Text>
      <Text style={layout.muted}>{route.region}</Text>
    </View>
    <ElevationChart profile={route.profile} height={56} label="Höhenprofil" />
    <Text style={layout.number}>{summary}</Text>
  </Pressable>;
}

const tab = StyleSheet.create({
  list: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  row: { gap: 10, padding: 16, borderRadius: 16, backgroundColor: colors.card },
});
