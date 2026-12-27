import { StyleSheet, useWindowDimensions } from 'react-native';

import { colors } from '@/theme/colors';

export const WIDE_WIDTH = 900;
export const useIsWide = () => useWindowDimensions().width >= WIDE_WIDTH;

/** Shared page structure. Screens add only what is specific to them. */
export const layout = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  page: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 24 },
  section: { gap: 12 },
  card: { gap: 16, padding: 20, borderRadius: 20, backgroundColor: colors.card },
  list: { borderRadius: 16, backgroundColor: colors.card, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.sunken },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 28, rowGap: 14 },
  grow: { flex: 1, minWidth: 0 },
  title: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '700' },
  body: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  number: { color: colors.ink, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dock: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
});
