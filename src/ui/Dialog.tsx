import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { Button } from '@/ui/kit';

type DialogAction = { label: string; variant?: 'primary' | 'secondary' | 'danger'; onPress?: () => void };
type DialogContent = { title: string; message: string; actions?: DialogAction[]; onDismiss?: () => void };

const DialogContext = createContext<(content: DialogContent) => void>(() => { throw new Error('DialogProvider fehlt.'); });

/** Replaces Alert.alert, which does nothing in React Native Web. */
export const useDialog = () => useContext(DialogContext);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<DialogContent | null>(null);
  const open = useCallback((next: DialogContent) => setContent(next), []);
  const actions = useMemo<DialogAction[]>(() => content?.actions ?? [{ label: 'Schließen', variant: 'secondary' }], [content]);
  const dismiss = () => {
    setContent(null);
    content?.onDismiss?.();
  };

  return <DialogContext.Provider value={open}>
    {children}
    <Modal visible={content !== null} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={dialog.backdrop}>
        <Pressable accessibilityLabel="Dialog schließen" onPress={dismiss} style={StyleSheet.absoluteFill} tabIndex={-1} />
        <View accessibilityRole="alert" style={dialog.card}>
          <Text accessibilityRole="header" aria-level={2} style={dialog.title}>{content?.title}</Text>
          <Text style={dialog.message}>{content?.message}</Text>
          <View style={dialog.actions}>
            {actions.map((action) => <Button key={action.label} label={action.label} variant={action.variant ?? 'primary'} onPress={() => { setContent(null); action.onPress?.(); }} />)}
          </View>
        </View>
      </View>
    </Modal>
  </DialogContext.Provider>;
}

const dialog = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(21, 34, 53, 0.5)' },
  card: { width: '100%', maxWidth: 420, gap: 10, padding: 22, borderRadius: 20, backgroundColor: colors.card },
  title: { color: colors.ink, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  message: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  actions: { gap: 8, marginTop: 10 },
});
