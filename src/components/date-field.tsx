import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Button, IconButton } from '@/components/primitives';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

export function localDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function DateField({ label, value, onChange, optional = false }: { label: string; value: string; onChange: (date: string) => void; optional?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const [open, setOpen] = useState(false);
  const parsed = new Date(value + 'T12:00:00');
  const selected = Number.isFinite(+parsed) ? parsed : new Date();
  const caption = value && Number.isFinite(+parsed) ? new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(parsed) : 'Elegir fecha';
  return <View style={{ gap: 6 }}>
    <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><Button icon="calendar" kind="secondary" title={open && Platform.OS !== 'android' ? 'Cerrar calendario' : caption} onPress={() => setOpen(!open)} /></View>
      {optional && value ? <IconButton icon="close" label={'Quitar ' + label.toLowerCase()} onPress={() => { onChange(''); setOpen(false); }} /> : null}
    </View>
    {open && Platform.OS !== 'android' ? <Button title="Elegir hoy" icon="check" kind="quiet" onPress={() => { onChange(localDateKey(new Date())); setOpen(false); }} /> : null}
    {open ? <DateTimePicker mode="date" value={selected} display={Platform.OS === 'ios' ? 'inline' : 'default'}
      locale="es_ES" accentColor={c.primary} themeVariant={c.onPrimary === '#FFFFFF' ? 'light' : 'dark'}
      onDismiss={() => setOpen(false)} onValueChange={(_, date) => { onChange(localDateKey(date)); setOpen(false); }} /> : null}
  </View>;
}
