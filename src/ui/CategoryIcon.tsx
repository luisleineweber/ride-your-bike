import { createElement, type ElementType } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

const categoryPaths: Record<string, string[]> = {
  Recovery: ['M20 11a8 8 0 1 0 1 4', 'M20 4v7h-7'],
  Endurance: ['M3 16l5-8 4 5 3-4 6 7'],
  'Zone 2': ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M7 9h10', 'M7 15h10'],
  Tempo: ['M4 15a8 8 0 1 1 16 0', 'M12 15l4-5', 'M12 15h.01'],
  Threshold: ['M5 6h14', 'M3 14h4l2-6h6l2 6h4'],
  'Sweet Spot': ['M20.8 8.8c0 5.2-8.8 10.2-8.8 10.2S3.2 14 3.2 8.8A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z', 'M12 8.5v4', 'M10 10.5h4'],
  VO2max: ['M7 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', 'M17 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', 'M10 11h4'],
  Aerobic: ['M4 12c2-4 5-6 8-6s6 2 8 6c-2 4-5 6-8 6s-6-2-8-6Z', 'M8 12h8'],
  Anaerobic: ['M14 2 8 12h5l-3 10 6-12h-4l3-8Z'],
  Neuromuscular: ['M4 12l4-4 4 4 4-4 4 4', 'M8 8v8', 'M16 8v8', 'M4 12l4 4 4-4 4 4 4-4'],
  'FTP Test': ['M6 3h9l3 3v15H6Z', 'M15 3v4h4', 'M9 13l2 2 4-4'],
  'Over-Under': ['M3 14h4l2-6 3 9 3-7 2 4h4'],
  Pyramid: ['M4 18h16', 'M7 14h10', 'M9.5 10h5', 'M11 6h2'],
  Intervalle: ['M4 17V7', 'M8 14v-4', 'M12 18V6', 'M16 12V8', 'M20 16v-6'],
  'Quick Workouts': ['M8 3h8', 'M12 3v3', 'M19 7l2-2', 'M12 9v4l3 2', 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z'],
  'Standard Workouts': ['M5 4h14v16H5Z', 'M8 2v4', 'M16 2v4', 'M5 9h14'],
  'Long Rides': ['M4 18c3-8 6 4 9-4s4 1 7-8', 'M4 18h.01', 'M20 6h.01'],
};

export function CategoryIcon({ category, color = '#246bfd', size = 28 }: { category: string; color?: string; size?: number }) {
  if (Platform.OS === 'web') {
    const Svg = 'svg' as unknown as ElementType;
    const Path = 'path' as unknown as ElementType;

    return createElement(
      Svg,
      { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
      ...(categoryPaths[category] ?? categoryPaths.Recovery).map((d, index) => createElement(Path, {
        key: `${category}-${index}`,
        d,
        stroke: color,
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        fill: 'none',
      })),
    );
  }

  return <View style={[iconStyles.root, { width: size, height: size }]}><View style={[iconStyles.fallbackMark, { borderColor: color }]} /></View>;
}

const iconStyles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  fallbackMark: { width: 16, height: 13, borderWidth: 2, borderRadius: 2, transform: [{ skewX: '-10deg' }] },
});
