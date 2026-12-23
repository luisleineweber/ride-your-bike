import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';
import { Icon, type IconName } from '@/ui/Icon';

type ButtonProps = { label: string; onPress: () => void; icon?: IconName; variant?: 'primary' | 'secondary' | 'danger' | 'quiet'; disabled?: boolean; style?: StyleProp<ViewStyle> };

export function Button({ label, onPress, icon, variant = 'primary', disabled = false, style }: ButtonProps) {
  const color = variant === 'danger' ? colors.red : variant === 'quiet' ? colors.blue : colors.ink;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [kit.button, kit[variant], pressed && kit.pressed, disabled && kit.disabled, style]}>
    {icon ? <Icon name={icon} size={20} color={color} /> : null}
    <Text style={[kit.buttonText, { color }]}>{label}</Text>
  </Pressable>;
}

export function IconButton({ icon, label, onPress, color = colors.ink, disabled = false, selected, style }: { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean; selected?: boolean; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} style={({ pressed }) => [kit.iconButton, pressed && kit.pressed, disabled && kit.disabled, style]}>
    <Icon name={icon} color={color} />
  </Pressable>;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} aria-pressed={selected} onPress={onPress} style={({ pressed }) => [kit.chip, selected && kit.chipSelected, pressed && kit.pressed]}>
    <Text style={[kit.chipText, selected && kit.chipTextSelected]}>{label}</Text>
  </Pressable>;
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: Array<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={kit.segmented}>
    {options.map((option) => {
      const selected = option.value === value;
      return <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onChange(option.value)} style={[kit.segment, selected && kit.segmentSelected]}>
        <Text style={[kit.segmentText, selected && kit.segmentTextSelected]}>{option.label}</Text>
      </Pressable>;
    })}
  </View>;
}

/** Calls `action` on press and repeats it while the button is held. */
function HoldButton({ icon, label, action, disabled, large }: { icon: IconName; label: string; action: () => void; disabled?: boolean; large?: boolean }) {
  const actionRef = useRef(action);
  actionRef.current = action;
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = () => clearInterval(timer.current);
  useEffect(() => stop, []);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => actionRef.current()} delayLongPress={350} onLongPress={() => { stop(); timer.current = setInterval(() => actionRef.current(), 110); }} onPressOut={stop} style={({ pressed }) => [kit.stepButton, large && kit.stepButtonLarge, pressed && kit.pressed, disabled && kit.disabled]}>
    <Icon name={icon} size={large ? 26 : 22} />
  </Pressable>;
}

export function Stepper({ label, value, unit, onStep, large = false }: { label: string; value: string; unit?: string; onStep: (direction: 1 | -1) => void; large?: boolean }) {
  return <View accessibilityRole="none" style={kit.stepper}>
    <HoldButton icon="minus" label={`${label} verringern`} action={() => onStep(-1)} large={large} />
    <View accessible accessibilityLabel={`${label}: ${value} ${unit ?? ''}`} style={kit.stepperValueWrap}>
      <Text style={[kit.stepperValue, large && kit.stepperValueLarge]}>{value}{unit ? <Text style={kit.stepperUnit}> {unit}</Text> : null}</Text>
    </View>
    <HoldButton icon="plus" label={`${label} erhöhen`} action={() => onStep(1)} large={large} />
  </View>;
}

/** Text field for whole numbers. Commits on blur or Enter and shows the accepted range when a value is outside it. */
export function NumberField({ label, value, unit, min, max, onCommit }: { label: string; value: number; unit: string; min: number; max: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const next = Number(draft);
    const isValid = draft !== '' && next >= min && next <= max;
    setInvalid(!isValid);
    if (isValid) onCommit(next);
  };
  return <View style={kit.numberField}>
    <View style={[kit.numberWrap, invalid && kit.numberWrapInvalid]}>
      <TextInput accessibilityLabel={`${label} in ${unit}`} aria-invalid={invalid} value={draft} onChangeText={(text) => { setDraft(text.replace(/[^0-9]/g, '')); setInvalid(false); }} onBlur={commit} onSubmitEditing={commit} inputMode="numeric" selectTextOnFocus maxLength={4} style={kit.numberInput} />
      <Text style={kit.numberUnit}>{unit}</Text>
    </View>
    {invalid ? <Text accessibilityLiveRegion="polite" style={kit.error}>{min} bis {max} {unit}</Text> : null}
  </View>;
}

export function Stat({ label, value, unit, color = colors.ink, size = 'medium', style }: { label: string; value: string; unit?: string; color?: string; size?: 'medium' | 'large'; style?: StyleProp<ViewStyle> }) {
  return <View style={[kit.stat, style]}>
    <Text style={kit.statLabel}>{label}</Text>
    <Text style={[kit.statValue, size === 'large' && kit.statValueLarge, { color }]}>{value}{unit ? <Text style={kit.statUnit}> {unit}</Text> : null}</Text>
  </View>;
}

export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'warning' | 'error'; children: ReactNode; action?: ReactNode }) {
  return <View accessibilityLiveRegion="polite" style={[kit.notice, tone === 'warning' && kit.noticeWarning, tone === 'error' && kit.noticeError]}>
    <Text style={kit.noticeText}>{children}</Text>
    {action}
  </View>;
}

export function ScreenHeader({ title, onBack, children }: { title: string; onBack?: () => void; children?: ReactNode }) {
  return <View style={kit.header}>
    {onBack ? <IconButton icon="back" label="Zurück" onPress={onBack} style={kit.headerBack} /> : null}
    <Text accessibilityRole="header" aria-level={1} style={kit.title}>{title}</Text>
    {children}
  </View>;
}

export function SectionTitle({ children }: { children: string }) {
  return <Text accessibilityRole="header" aria-level={2} style={kit.sectionTitle}>{children}</Text>;
}

/** Five dots; filled dots show the difficulty. */
export function Difficulty({ value }: { value: number }) {
  return <View accessible accessibilityRole="image" accessibilityLabel={`Schwierigkeit ${value} von 5`} style={kit.dots}>
    {[1, 2, 3, 4, 5].map((dot) => <View key={dot} style={[kit.dot, dot <= value && kit.dotFilled]} />)}
  </View>;
}

const kit = StyleSheet.create({
  button: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20, borderRadius: 14 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  danger: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  quiet: { backgroundColor: 'transparent', paddingHorizontal: 12, minHeight: 44 },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.4 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  chipTextSelected: { color: '#ffffff' },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: colors.sunken },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10 },
  segmentSelected: { backgroundColor: colors.card },
  segmentText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  segmentTextSelected: { color: colors.ink, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.sunken },
  stepButtonLarge: { width: 60, height: 60, borderRadius: 18 },
  stepperValueWrap: { minWidth: 92, alignItems: 'center', flexGrow: 1 },
  stepperValue: { color: colors.ink, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stepperValueLarge: { fontSize: 40, lineHeight: 46, fontWeight: '800', letterSpacing: -1 },
  stepperUnit: { color: colors.muted, fontSize: 15, fontWeight: '600', letterSpacing: 0 },
  numberField: { alignItems: 'flex-end', gap: 4 },
  numberWrap: { flexDirection: 'row', alignItems: 'center', width: 116, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  numberWrapInvalid: { borderColor: colors.red },
  numberInput: { flex: 1, minWidth: 0, color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'right', fontVariant: ['tabular-nums'], paddingVertical: 8 },
  numberUnit: { color: colors.muted, fontSize: 14, fontWeight: '600', marginLeft: 6 },
  error: { color: colors.red, fontSize: 13, fontWeight: '600' },
  stat: { gap: 2, minWidth: 76 },
  statLabel: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  statValue: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statValueLarge: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.5 },
  statUnit: { color: colors.muted, fontSize: 14, fontWeight: '600', letterSpacing: 0 },
  notice: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.blueSoft },
  noticeWarning: { backgroundColor: colors.warningSoft },
  noticeError: { backgroundColor: colors.redSoft },
  noticeText: { flex: 1, minWidth: 200, color: colors.ink, fontSize: 15, lineHeight: 21 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  headerBack: { marginLeft: -10 },
  title: { flex: 1, color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  sectionTitle: { color: colors.ink, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#cfd7d8' },
  dotFilled: { backgroundColor: colors.ink },
});
