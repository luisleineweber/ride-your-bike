import { createElement, type ElementType } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

export type NavigationIconName = 'home' | 'workouts' | 'history' | 'more' | 'player';

const paths: Record<NavigationIconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 22v-6h6v6',
  workouts: 'M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  player: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM10 8l6 4-6 4V8Z',
};

export function NavigationIcon({ name, color, size = 24 }: { name: NavigationIconName; color: string; size?: number }) {
  if (Platform.OS === 'web') {
    const Svg = 'svg' as unknown as ElementType;
    const Path = 'path' as unknown as ElementType;
    return createElement(Svg, { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true }, createElement(Path, {
      d: paths[name],
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      fill: 'none',
    }));
  }

  return <View style={[iconStyles.root, { width: size, height: size }]}>
    {name === 'home' && <><View style={[iconStyles.homeRoof, { borderColor: color }]} /><View style={[iconStyles.homeBase, { borderColor: color }]} /><View style={[iconStyles.homeDoor, { backgroundColor: color }]} /></>}
    {name === 'workouts' && <><View style={[iconStyles.dumbbellBar, { backgroundColor: color }]} /><View style={[iconStyles.dumbbellWeight, iconStyles.dumbbellWeightLeft, { borderColor: color }]} /><View style={[iconStyles.dumbbellWeight, iconStyles.dumbbellWeightRight, { borderColor: color }]} /></>}
    {name === 'history' && <><View style={[iconStyles.historyRing, { borderColor: color }]} /><View style={[iconStyles.historyMinute, { backgroundColor: color }]} /><View style={[iconStyles.historyHour, { backgroundColor: color }]} /></>}
    {name === 'more' && <View style={iconStyles.moreDots}>{[0, 1, 2].map((dot) => <View key={dot} style={[iconStyles.moreDot, { backgroundColor: color }]} />)}</View>}
    {name === 'player' && <><View style={[iconStyles.playerRing, { borderColor: color }]} /><View style={[iconStyles.playerTriangle, { borderLeftColor: color }]} /></>}
  </View>;
}

const iconStyles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  homeRoof: { position: 'absolute', top: 4, width: 14, height: 14, borderTopWidth: 2, borderLeftWidth: 2, transform: [{ rotate: '45deg' }] },
  homeBase: { position: 'absolute', bottom: 4, width: 17, height: 12, borderWidth: 2, borderTopWidth: 0, borderRadius: 2 },
  homeDoor: { position: 'absolute', bottom: 4, width: 3, height: 7, borderRadius: 1 },
  dumbbellBar: { position: 'absolute', width: 13, height: 2, borderRadius: 1 },
  dumbbellWeight: { position: 'absolute', width: 7, height: 13, borderWidth: 2, borderRadius: 2 },
  dumbbellWeightLeft: { left: 2 },
  dumbbellWeightRight: { right: 2 },
  historyRing: { position: 'absolute', width: 19, height: 19, borderWidth: 2, borderRadius: 10 },
  historyMinute: { position: 'absolute', width: 2, height: 7, borderRadius: 1, top: 5 },
  historyHour: { position: 'absolute', width: 6, height: 2, borderRadius: 1, top: 11, left: 12, transform: [{ rotate: '25deg' }] },
  moreDots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  moreDot: { width: 4, height: 4, borderRadius: 2 },
  playerRing: { position: 'absolute', width: 20, height: 20, borderWidth: 2, borderRadius: 10 },
  playerTriangle: { marginLeft: 2, borderTopWidth: 5, borderBottomWidth: 5, borderLeftWidth: 7, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
});
