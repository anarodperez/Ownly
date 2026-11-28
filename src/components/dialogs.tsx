import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, View, type AlertButton } from 'react-native';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';
import { Icon } from './system-icon';

type Dialog = { title: string; message?: string; buttons?: AlertButton[] };
type OpenDialog = (title: string, message?: string, buttons?: AlertButton[]) => void;
const OpenContext = createContext<OpenDialog | null>(null);
const HostContext = createContext<{
  dialog: Dialog | null; active: string; close: () => void; register: (id: string) => () => void;
} | null>(null);

export function useDialog() {
  const open = useContext(OpenContext);
  if (!open) throw new Error('Missing DialogProvider');
  return open;
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [hosts, setHosts] = useState<string[]>([]);
  const open = useCallback<OpenDialog>((title, message, buttons) => setDialog({ title, message, buttons }), []);
  const close = useCallback(() => setDialog(null), []);
  const register = useCallback((id: string) => {
    setHosts((current) => [...current, id]);
    return () => setHosts((current) => current.filter((host) => host !== id));
  }, []);
  return <OpenContext.Provider value={open}>
    <HostContext.Provider value={{ dialog, active: hosts.at(-1) ?? 'root', close, register }}>
      {children}
      <DialogHost root />
    </HostContext.Provider>
  </OpenContext.Provider>;
}

export function DialogHost({ root = false, enabled = true }: { root?: boolean; enabled?: boolean }) {
  const id = useId();
  const host = useContext(HostContext);
  const register = host?.register;
  const c = useTheme(useOwnly().themeMode);
  useEffect(() => {
    if (!root && enabled) return register?.(id);
  }, [enabled, id, register, root]);
  if (!host?.dialog || host.active !== (root ? 'root' : id)) return null;

  const { title, message, buttons } = host.dialog;
  const actions: AlertButton[] = buttons?.length ? buttons : [{ text: 'Entendido' }];
  const destructive = actions.some((button) => button.style === 'destructive');
  const warning = destructive || /^(No se|Falta|Configura|Enlace no|Las contraseñas|Contraseña demasiado)|parcialmente/i.test(title);
  const cancel = actions.find((button) => button.style === 'cancel');

  function dismiss() {
    if (!buttons?.length || cancel) {
      host?.close();
      cancel?.onPress?.();
    }
  }

  return <Modal transparent animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 22 }}>
      <Pressable accessible={false} onPress={dismiss} style={{ position: 'absolute', inset: 0, backgroundColor: c.overlay }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, maxHeight: '85%', backgroundColor: c.surface, borderRadius: 24, padding: 20, gap: 16 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: warning ? c.orangeSoft : c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={destructive ? 'trash' : warning ? 'warning' : 'info'} color={warning ? c.orange : c.primary} size={23} />
        </View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 7 }}>
          <Text accessibilityRole="header" style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>{title}</Text>
          {message ? <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>{message}</Text> : null}
        </ScrollView>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {actions.map((button) => {
            const quiet = button.style === 'cancel';
            const danger = button.style === 'destructive';
            return <Pressable key={button.text} accessibilityRole="button"
              onPress={() => { host.close(); button.onPress?.(); }}
              style={({ pressed }) => ({ flexGrow: 1, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: quiet ? c.surfaceAlt : danger ? c.redSoft : c.primary, opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ color: quiet ? c.text : danger ? c.red : c.onPrimary, fontWeight: '700', textAlign: 'center' }}>{button.text}</Text>
            </Pressable>;
          })}
        </View>
      </View>
    </View>
  </Modal>;
}
