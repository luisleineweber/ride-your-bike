import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Polygon, Rect } from 'react-native-svg';

import type { HeartRateStep } from '@/domain/heart-rate-control';
import type { ElevationProfile } from '@/domain/physics';
import { stepAverage, totalSeconds, type WorkoutStep } from '@/domain/workout';
import { getPowerZone, heartRateZones } from '@/domain/zones';
import { colors, heartRateZoneColors, zoneColors } from '@/theme/colors';
import { formatClock } from '@/ui/format';

/** SVG that fills the available width with a fixed pixel height. */
function Plot({ height, label, children }: { height: number; label: string; children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height, width: '100%' }}>
    {width > 0 ? <Svg width={width} height={height}>{children(width)}</Svg> : null}
  </View>;
}

type ProfileProps = { steps: WorkoutStep[]; height: number; label: string; ftpLine?: boolean };

/** Power profile of a workout. The colours follow the power zones. */
export const WorkoutProfile = memo(function WorkoutProfile({ steps, height, label, ftpLine = false }: ProfileProps) {
  const seconds = totalSeconds(steps);
  const peak = Math.max(1.1, ...steps.map((step) => Math.max(step.powerLow, step.powerHigh)));
  const y = (power: number) => height - (power / peak) * (height - 2);
  return <Plot height={height} label={label}>{(width) => {
    let start = 0;
    const gap = steps.length > width / 6 ? 0 : 1;
    return <>
      {steps.map((step, index) => {
        const left = (start / seconds) * width;
        start += step.seconds;
        const right = Math.max(left + 1, (start / seconds) * width - gap);
        return <Polygon key={index} points={`${left},${height} ${left},${y(step.powerLow)} ${right},${y(step.powerHigh)} ${right},${height}`} fill={zoneColors[getPowerZone(stepAverage(step)).id - 1]} />;
      })}
      {ftpLine ? <Line x1={0} x2={width} y1={y(1)} y2={y(1)} stroke={colors.ink} strokeOpacity={0.45} strokeDasharray="4 4" /> : null}
    </>;
  }}</Plot>;
});

export const HeartRateProfile = memo(function HeartRateProfile({ steps, height, label }: { steps: HeartRateStep[]; height: number; label: string }) {
  const seconds = totalSeconds(steps);
  const y = (fraction: number) => height - ((fraction - 0.4) / 0.6) * height;
  return <Plot height={height} label={label}>{(width) => {
    let start = 0;
    return steps.map((step, index) => {
      const left = (start / seconds) * width;
      start += step.seconds;
      const middle = (step.low + step.high) / 2;
      const zone = heartRateZones.find((item) => middle < item.max) ?? heartRateZones[4];
      return <Rect key={index} x={left} width={Math.max(1, (step.seconds / seconds) * width - 1)} y={y(step.high)} height={height - y(step.high)} fill={heartRateZoneColors[zone.id - 1]} />;
    });
  }}</Plot>;
});

export const ElevationChart = memo(function ElevationChart({ profile, height, label }: { profile: ElevationProfile; height: number; label: string }) {
  const distance = profile[profile.length - 1][0];
  const elevations = profile.map(([, elevation]) => elevation);
  const low = Math.min(...elevations);
  // A minimum range keeps flat routes looking flat.
  const range = Math.max(150, Math.max(...elevations) - low);
  return <Plot height={height} label={label}>{(width) => {
    const line = profile.map(([km, elevation]) => `${(km / distance) * width},${height - 6 - ((elevation - low) / range) * (height - 12)}`);
    return <><Polygon points={`0,${height} ${line.join(' ')} ${width},${height}`} fill={zoneColors[2]} fillOpacity={0.3} /><Path d={`M${line.join('L')}`} stroke={colors.green} strokeWidth={2} fill="none" /></>;
  }}</Plot>;
});

/** Line that marks the position on top of a profile. `progress` runs from 0 to 1. */
export function ProgressOverlay({ progress, children }: { progress: number; children: ReactNode }) {
  const left = `${Math.min(1, progress) * 100}%` as const;
  return <View>
    {children}
    <View style={[chart.passed, { width: left }]} />
    <View style={[chart.marker, { left }]} />
  </View>;
}

/** Averages samples into buckets so that long rides stay readable and fast. */
function bucket(values: number[], count: number, isGap?: (value: number) => boolean) {
  const size = Math.max(1, values.length / count);
  const result: Array<number | null> = [];
  for (let start = 0; start < values.length; start += size) {
    const part = values.slice(Math.floor(start), Math.max(Math.floor(start) + 1, Math.floor(start + size))).filter((value) => !isGap?.(value));
    result.push(part.length ? part.reduce((sum, value) => sum + value, 0) / part.length : null);
  }
  return result;
}

export const LineChart = memo(function LineChart({ values, seconds, color, unit, label, height = 130, zeroIsGap = false }: { values: number[]; seconds: number; color: string; unit: string; label: string; height?: number; zeroIsGap?: boolean }) {
  const points = bucket(values, 240, zeroIsGap ? (value) => value === 0 : undefined);
  const measured = points.filter((value): value is number => value !== null);
  if (!measured.length) return null;
  const low = zeroIsGap ? Math.floor((Math.min(...measured) - 5) / 10) * 10 : 0;
  const high = Math.max(low + 10, Math.ceil(Math.max(...measured) / 10) * 10);
  return <View style={chart.frame}>
    <View style={[chart.axis, { height }]}><Text style={chart.axisText}>{high} {unit}</Text><Text style={chart.axisText}>{low}</Text></View>
    <View style={chart.plot}>
      <Plot height={height} label={label}>{(width) => {
        let pen = 'M';
        const path = points.map((value, index) => {
          if (value === null) {
            pen = 'M';
            return '';
          }
          const segment = `${pen}${((index / Math.max(1, points.length - 1)) * width).toFixed(1)},${(height - 2 - ((value - low) / (high - low)) * (height - 4)).toFixed(1)}`;
          pen = 'L';
          return segment;
        }).join('');
        return <>
          {[0.01, 0.5, 0.995].map((position) => <Line key={position} x1={0} x2={width} y1={height * position} y2={height * position} stroke={colors.border} />)}
          <Path d={path} stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none" />
        </>;
      }}</Plot>
      <View style={chart.timeAxis}><Text style={chart.axisText}>0:00</Text><Text style={chart.axisText}>{formatClock(seconds / 2)}</Text><Text style={chart.axisText}>{formatClock(seconds)}</Text></View>
    </View>
  </View>;
});

/** Weekly totals as bars. The last bar is the current week. */
export function WeekBars({ weeks, unit }: { weeks: Array<{ label: string; value: number }>; unit: string }) {
  const max = Math.max(1, ...weeks.map((week) => week.value));
  return <View accessible accessibilityRole="image" accessibilityLabel={weeks.map((week) => `${week.label}: ${week.value} ${unit}`).join(', ')} style={chart.weeks}>
    {weeks.map((week, index) => <View key={week.label} style={chart.week}>
      <Text style={chart.axisText}>{week.value || ''}</Text>
      <View style={[chart.weekBar, { height: Math.max(3, (week.value / max) * 72), backgroundColor: index === weeks.length - 1 ? colors.ink : '#b4bfc9' }]} />
      <Text numberOfLines={1} style={chart.axisText}>{week.label}</Text>
    </View>)}
  </View>;
}

const chart = StyleSheet.create({
  passed: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.6)' },
  marker: { position: 'absolute', top: -4, bottom: -4, width: 3, marginLeft: -1.5, borderRadius: 2, backgroundColor: colors.ink },
  frame: { flexDirection: 'row', gap: 8 },
  axis: { width: 48, justifyContent: 'space-between', alignItems: 'flex-end' },
  axisText: { color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  plot: { flex: 1, gap: 4 },
  timeAxis: { flexDirection: 'row', justifyContent: 'space-between' },
  weeks: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  week: { flex: 1, alignItems: 'center', gap: 4 },
  weekBar: { width: '100%', maxWidth: 44, borderRadius: 5 },
});
