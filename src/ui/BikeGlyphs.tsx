import { createElement, type ElementType } from 'react';
import { Platform, View } from 'react-native';
import { colors } from '@/theme/colors';
import { styles } from '@/ui/app-styles';

export type DeviceGlyphName = 'trainer' | 'heart' | 'bluetooth' | 'battery' | 'check' | 'warning' | 'info' | 'chevron';

export function DeviceGlyph({ name, size = 22, color = colors.ink }: { name: DeviceGlyphName; size?: number; color?: string }) {
  const scale = size / 22;
  if (name === 'trainer') return <View style={[styles.deviceGlyph, { width: size, height: size }]}><View style={[styles.deviceGlyphWheel, { width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, left: size * 0.05, bottom: size * 0.04, borderColor: color }]} /><View style={[styles.deviceGlyphWheel, { width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, right: size * 0.05, bottom: size * 0.04, borderColor: color }]} /><View style={[styles.deviceGlyphBar, { width: size * 0.52, height: Math.max(1.5, size * 0.09), left: size * 0.24, bottom: size * 0.28, backgroundColor: color, transform: [{ rotate: '-18deg' }] }]} /><View style={[styles.deviceGlyphBar, { width: size * 0.38, height: Math.max(1.5, size * 0.09), left: size * 0.38, bottom: size * 0.48, backgroundColor: color, transform: [{ rotate: '52deg' }] }]} /></View>;
  if (name === 'heart') return <View style={[styles.deviceGlyph, { width: size, height: size }]}><View style={[styles.deviceGlyphHeartPart, { width: size * 0.43, height: size * 0.43, left: size * 0.08, top: size * 0.18, borderColor: color, transform: [{ rotate: '45deg' }] }]} /><View style={[styles.deviceGlyphHeartPart, { width: size * 0.43, height: size * 0.43, right: size * 0.08, top: size * 0.18, borderColor: color, transform: [{ rotate: '45deg' }] }]} /></View>;
  if (name === 'battery') return <View style={[styles.deviceGlyphBattery, { width: size * 0.78, height: size * 0.48, borderColor: color }]}><View style={[styles.deviceGlyphBatteryFill, { width: size * 0.35, backgroundColor: color }]} /><View style={[styles.deviceGlyphBatteryCap, { width: size * 0.1, height: size * 0.2, right: -size * 0.12, backgroundColor: color }]} /></View>;
  if (name === 'bluetooth') return <View style={[styles.deviceGlyphBluetooth, { width: size, height: size, transform: [{ scale }] }]}><View style={[styles.deviceGlyphBluetoothStem, { backgroundColor: color }]} /><View style={[styles.deviceGlyphBluetoothArm, styles.deviceGlyphBluetoothArmTop, { borderColor: color }]} /><View style={[styles.deviceGlyphBluetoothArm, styles.deviceGlyphBluetoothArmBottom, { borderColor: color }]} /></View>;
  if (name === 'check') return <View style={[styles.deviceGlyphCheck, { width: size * 0.55, height: size * 0.3, borderColor: color }]} />;
  if (name === 'warning') return <View style={[styles.deviceGlyphWarning, { width: size, height: size, borderColor: color }]}><View style={[styles.deviceGlyphWarningStem, { backgroundColor: color }]} /><View style={[styles.deviceGlyphWarningDot, { backgroundColor: color }]} /></View>;
  if (name === 'info') return <View style={[styles.deviceGlyphInfo, { width: size, height: size, borderColor: color }]}><View style={[styles.deviceGlyphInfoStem, { backgroundColor: color }]} /><View style={[styles.deviceGlyphInfoDot, { backgroundColor: color }]} /></View>;
  return <View style={[styles.deviceGlyphChevron, { width: size * 0.38, height: size * 0.38, borderColor: color }]} />;
}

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
