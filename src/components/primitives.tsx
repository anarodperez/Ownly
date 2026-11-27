import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated as NativeAnimated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { modalTheme, ThemeScope, useTheme } from '@/theme';
import { useOwnly } from '@/providers/ownly-provider';
import { Icon, type IconName } from './system-icon';

export function Screen({ children, scroll = true, style, header }: { children: ReactNode; scroll?: boolean; style?: ViewStyle; header?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { themeMode, syncError, syncing, refreshRemote } = useOwnly();
  const c = useTheme(themeMode);
  const syncNotice = syncError ? <Pressable onPress={() => void refreshRemote()} accessibilityRole="button" style={{ marginTop: 10, padding: 13, borderRadius: 14, backgroundColor: c.orangeSoft, flexDirection: 'row', alignItems: 'center', gap: 9 }}><Icon name="bolt" color={c.orange} size={17} /><Text style={{ color: c.text, fontSize: 12, lineHeight: 17, flex: 1 }}>No se han sincronizado los cambios. Toca para volver a intentarlo.</Text><Icon name="arrow" color={c.orange} size={16} /></Pressable> : syncing ? <View style={{ marginTop: 10, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 7 }}><ActivityIndicator size="small" color={c.primary} /><Text style={{ color: c.muted, fontSize: 12 }}>Sincronizando tus datos…</Text></View> : null;
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: c.background }, style]}>{header}{!header ? <View style={{ height: insets.top }} /> : null}{syncNotice}{children}</View>;
  return (
    <View style={[{ flex: 1, backgroundColor: c.background }, style]}>
      {header}
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: header ? 20 : (Platform.OS === 'android' ? insets.top : 0) + 12, paddingBottom: Math.max(insets.bottom, 16) + 28, gap: 24 }}>
        {syncNotice}
        {children}
      </ScrollView>
    </View>
  );
}

export function AppSectionHeader({ title, icon, subtitle, onAdd, onBack, showSettings = true }: { title: string; icon: IconName; subtitle?: string; onAdd?: () => void; onBack?: () => void; showSettings?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return <View style={{ backgroundColor: c.header, paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 20, gap: 17, borderBottomLeftRadius: 25, borderBottomRightRadius: 25, overflow: 'hidden' }}>
    <StatusBar style="light" />
    <View pointerEvents="none" style={{ position: 'absolute', top: -100, right: -85, width: 230, height: 230, borderRadius: 125, backgroundColor: c.headerAccent, opacity: 0.24 }} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}><Text style={{ color: '#FFFFFF', fontSize: 21, lineHeight: 25, fontWeight: '800' }}>O</Text></View>
      <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700', letterSpacing: 0.1, flex: 1 }}>Ownly</Text>
      {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.13)', alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={20} color="#FFFFFF" /></Pressable> : showSettings ? <Pressable accessibilityRole="button" accessibilityLabel="Ajustes" onPress={() => router.push('/settings')} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.13)', alignItems: 'center', justifyContent: 'center' }}><Icon name="settings" size={24} color="#FFFFFF" /></Pressable> : null}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color="#FFFFFF" /></View>
          <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.45 }}>{title}</Text>
        </View>
        {subtitle ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.80)', fontSize: 13, lineHeight: 18 }}>{subtitle}</Text> : null}
      </View>
      {onAdd ? <Pressable accessibilityRole="button" accessibilityLabel={`Añadir en ${title}`} onPress={onAdd} hitSlop={6} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.headerAccent, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' }}><Icon name="plus" size={24} color="#FFFFFF" /></Pressable> : null}
    </View>
  </View>;
}

export function Heading({ title, subtitle, trailing }: { title: string; subtitle?: string; trailing?: ReactNode }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: c.text, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 }} selectable>{title}</Text>
      {subtitle ? <Text style={{ color: c.muted, fontSize: 15, lineHeight: 21 }} selectable>{subtitle}</Text> : null}
    </View>
    {trailing}
  </View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    <Text style={{ color: c.text, fontSize: 18, fontWeight: '600' }}>{title}</Text>
    {action && onAction ? <Pressable onPress={onAction} hitSlop={8}><Text style={{ color: c.primary, fontSize: 14, fontWeight: '600' }}>{action}</Text></Pressable> : null}
  </View>;
}

export function Surface({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={[{ backgroundColor: c.surface, borderRadius: 22, padding: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, boxShadow: c.surfaceShadow }, style]}>{children}</View>;
}

const rowEntering = FadeIn.duration(150).reduceMotion(ReduceMotion.System);
const rowExiting = FadeOut.duration(120).reduceMotion(ReduceMotion.System);

export function MotionRow({ children }: { children: ReactNode }) {
  return <Animated.View entering={rowEntering} exiting={rowExiting}>{children}</Animated.View>;
}

export function IconButton({ icon, onPress, label, tone = 'surface' }: { icon: IconName; onPress: () => void; label: string; tone?: 'surface' | 'primary' | 'soft' }) {
  const c = useTheme(useOwnly().themeMode);
  const backgroundColor = tone === 'primary' ? c.primary : tone === 'soft' ? c.primarySoft : c.surface;
  const color = tone === 'primary' ? c.onPrimary : c.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor }}><Icon name={icon} size={21} color={color} /></Pressable>;
}

export function Button({ title, onPress, icon, kind = 'primary', disabled = false, loading = false }: { title: string; onPress: () => void; icon?: IconName; kind?: 'primary' | 'secondary' | 'quiet' | 'destructive'; disabled?: boolean; loading?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const bg = kind === 'primary' ? c.primary : kind === 'secondary' ? c.primarySoft : kind === 'destructive' ? c.redSoft : 'transparent';
  const color = kind === 'primary' ? c.onPrimary : kind === 'destructive' ? c.red : c.primary;
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  useEffect(() => { setPressed(false); }, [disabled]);
  return <Animated.View style={{ transform: [{ scale: pressed && !reducedMotion ? 0.98 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: 'ease-out' }}><Pressable accessibilityRole="button" disabled={disabled || loading} onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} pressRetentionOffset={{ top: 12, right: 12, bottom: 12, left: 12 }} style={{ minHeight: 50, paddingHorizontal: 18, borderRadius: 16, backgroundColor: bg, flexDirection: 'row', gap: 9, justifyContent: 'center', alignItems: 'center', opacity: disabled || loading ? 0.55 : 1, borderCurve: 'continuous' }}>
    {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Icon name={icon} size={18} color={color} /> : null}
    <Text style={{ color, fontSize: 15, fontWeight: '600' }}>{title}</Text>
  </Pressable></Animated.View>;
}

export function Field({ label, accessory, containerStyle, autoGrow = false, onContentSizeChange, scrollEnabled, ...props }: TextInputProps & { label?: string; accessory?: ReactNode; containerStyle?: ViewStyle; autoGrow?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const [autoHeight, setAutoHeight] = useState(54);
  const maxAutoHeight = 180;
  function handleContentSizeChange(event: Parameters<NonNullable<TextInputProps['onContentSizeChange']>>[0]) {
    const height = Math.min(maxAutoHeight, Math.max(54, Math.ceil(event.nativeEvent.contentSize.height)));
    setAutoHeight(height);
    onContentSizeChange?.(event);
  }
  return <View style={[{ gap: 8 }, containerStyle]}>
    {label ? <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{label}</Text> : null}
    <View style={accessory ? { minHeight: 50, flexDirection: 'row', alignItems: 'center', backgroundColor: c.surfaceAlt, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line } : undefined}>
      <TextInput placeholderTextColor={c.inputMuted} {...props} onContentSizeChange={autoGrow ? handleContentSizeChange : onContentSizeChange} scrollEnabled={autoGrow ? autoHeight >= maxAutoHeight : scrollEnabled} style={[{ minHeight: 50, backgroundColor: accessory ? 'transparent' : c.surfaceAlt, color: c.inputText, borderRadius: 14, borderWidth: accessory ? 0 : 1, borderColor: c.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, borderCurve: 'continuous' }, accessory ? { flex: 1, paddingRight: 0 } : undefined, props.style, autoGrow ? { height: autoHeight, minHeight: 54, maxHeight: maxAutoHeight, paddingVertical: 12 } : undefined]} />
      {accessory}
    </View>
  </View>;
}

export function PasswordField(props: Omit<TextInputProps, 'secureTextEntry'> & { label?: string }) {
  const [visible, setVisible] = useState(false);
  const c = useTheme(useOwnly().themeMode);
  const reducedMotion = useReducedMotion();
  const blink = useRef(new NativeAnimated.Value(1)).current;
  function toggleVisibility() {
    setVisible((current) => !current);
    if (!reducedMotion) {
      blink.stopAnimation();
      blink.setValue(1);
      NativeAnimated.sequence([
        NativeAnimated.timing(blink, { toValue: 0.08, duration: 75, useNativeDriver: true }),
        NativeAnimated.timing(blink, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
    }
  }
  return <Field {...props} secureTextEntry={!visible} accessory={
    <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={toggleVisibility} hitSlop={8} style={{ width: 48, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
      <NativeAnimated.View style={{ transform: [{ scaleY: blink }] }}><Icon name={visible ? 'eye' : 'eyeOff'} size={21} color={c.muted} /></NativeAnimated.View>
    </Pressable>
  } />;
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { label: string; value: T }[]; value: T; onChange: (value: T) => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', gap: 4, backgroundColor: c.surfaceAlt, padding: 4, borderRadius: 14 }}>
    {options.map((option) => <Pressable key={option.value} onPress={() => onChange(option.value)} style={{ flex: 1, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 11, backgroundColor: value === option.value ? c.surface : 'transparent' }}><Text style={{ color: value === option.value ? c.text : c.inputMuted, fontWeight: value === option.value ? '600' : '500', fontSize: 14 }}>{option.label}</Text></Pressable>)}
  </View>;
}

const sheetSectionLayout = LinearTransition.duration(220).reduceMotion(ReduceMotion.System);
const sheetSectionEntering = FadeIn.duration(150).reduceMotion(ReduceMotion.System);
const sheetSectionExiting = FadeOut.duration(100).reduceMotion(ReduceMotion.System);

export function SheetAccordion({ icon, title, detail, children, defaultExpanded = false }: { icon: IconName; title: string; detail?: string; children: ReactNode; defaultExpanded?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const [expanded, setExpanded] = useState(defaultExpanded);
  return <Animated.View layout={sheetSectionLayout} style={{ overflow: 'hidden', borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${expanded ? 'contraer' : 'expandir'}`} accessibilityState={{ expanded }} onPress={() => setExpanded((value) => !value)} style={({ pressed }) => [{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: expanded ? c.surfaceAlt : c.surface }, pressed ? { opacity: 0.86 } : null]}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={c.primary} size={20} /></View>
      <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }}>{title}</Text>{detail ? <Text numberOfLines={2} style={{ color: c.muted, fontSize: 12, lineHeight: 16 }}>{detail}</Text> : null}</View>
      <Icon name={expanded ? 'chevronDown' : 'chevronRight'} color={c.muted} size={20} />
    </Pressable>
    {expanded ? <Animated.View entering={sheetSectionEntering} exiting={sheetSectionExiting} layout={sheetSectionLayout} style={{ paddingHorizontal: 15, paddingTop: 17, paddingBottom: 18, gap: 16, borderTopWidth: 1, borderTopColor: c.line }}>
      {children}
    </Animated.View> : null}
  </Animated.View>;
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const c = useTheme(useOwnly().themeMode);
  const sheetTheme = modalTheme(c);
  const insets = useSafeAreaInsets();
  const titleIcon: IconName = /gasto|ingreso|movimiento|dinero/i.test(title) ? 'creditCard' : /receta|comida/i.test(title) ? 'food' : /tarea|limpieza/i.test(title) ? 'calendar' : /producto|inventario/i.test(title) ? 'inventory' : /deseo/i.test(title) ? 'heart' : /elemento|lista/i.test(title) ? 'basket' : /casa/i.test(title) ? 'house' : 'sparkle';

  return <Modal transparent visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar ventana" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: sheetTheme.overlay }]} />
        <NativeAnimated.View style={{ maxHeight: '94%', backgroundColor: sheetTheme.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', paddingBottom: Math.max(insets.bottom, 12), zIndex: 1, elevation: 1, borderWidth: 1, borderBottomWidth: 0, borderColor: sheetTheme.line, boxShadow: sheetTheme.modalShadow }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16, backgroundColor: sheetTheme.background, borderBottomWidth: 1, borderBottomColor: sheetTheme.modalDivider }}>
          <View style={{ width: 38, height: 4, borderRadius: 3, backgroundColor: sheetTheme.line, alignSelf: 'center', marginBottom: 15 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: sheetTheme.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={titleIcon} size={21} color={sheetTheme.primary} /></View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={2} style={{ color: sheetTheme.text, fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.25 }}>{title}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} hitSlop={8} style={({ pressed }) => [{ width: 42, height: 42, borderRadius: 14, backgroundColor: sheetTheme.surfaceAlt, alignItems: 'center', justifyContent: 'center' }, pressed ? { opacity: 0.72 } : null]}><Icon name="close" size={19} color={sheetTheme.muted} /></Pressable>
          </View>
        </View>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1, backgroundColor: sheetTheme.background }} contentContainerStyle={{ gap: 16, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 22 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
          <ThemeScope theme={sheetTheme}>{children}</ThemeScope>
        </ScrollView>
        </NativeAnimated.View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

export function EmptyState({ title, detail, icon = 'sparkle' }: { title: string; detail: string; icon?: IconName }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ alignItems: 'center', paddingVertical: 24, gap: 10 }}>
    <View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: c.primarySoft }}><Icon name={icon} size={26} color={c.primary} /></View>
    <Text style={{ color: c.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 250 }}>{detail}</Text>
  </View>;
}
