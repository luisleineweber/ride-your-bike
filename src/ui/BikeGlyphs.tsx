import { createElement, type ElementType } from 'react';
import { Platform, View } from 'react-native';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';

export function BikeGlyph({ compact = false }: { compact?: boolean }) {
  const glyph = <View style={[styles.bikeGlyph, compact && styles.bikeGlyphCompact]}><View style={[styles.bikeWheel, styles.bikeWheelLeft]} /><View style={[styles.bikeWheel, styles.bikeWheelRight]} /><View style={styles.bikeFrameBottom} /><View style={styles.bikeFrameTop} /><View style={styles.bikeFrameStem} /><View style={styles.bikeHandle} /><View style={styles.bikeSeat} /></View>;
  return compact ? <View style={styles.compactBikeWrap}>{glyph}</View> : glyph;
}

export function ConnectionBikeGlyph({ compact = false }: { compact?: boolean }) {
  if (Platform.OS !== 'web') return <BikeGlyph compact={compact} />;
  const SvgElement = 'svg' as unknown as ElementType;
  const SvgShape = 'circle' as unknown as ElementType;
  const SvgPath = 'path' as unknown as ElementType;
  const glyph = <View style={[styles.bikeGlyph, compact && styles.bikeGlyphCompact]}>{createElement(SvgElement, { width: 58, height: 58, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': true }, createElement(SvgShape, { cx: 19, cy: 43, r: 9, stroke: colors.ink, strokeWidth: 2.5 }), createElement(SvgShape, { cx: 47, cy: 43, r: 9, stroke: colors.ink, strokeWidth: 2.5 }), createElement(SvgPath, { d: 'M19 43 29 24l9 19M19 43h19M29 24l8 1 10 18M29 24l-4-4M25 20h-5M47 43l3-18 5-3M50 25l5 0', stroke: colors.ink, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))}</View>;
  return compact ? <View style={styles.compactBikeWrap}>{glyph}</View> : glyph;
}