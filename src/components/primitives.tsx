import { DialogHost } from '@/components/dialogs';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Animated as NativeAnimated, Platform, Pressable, ScrollView, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, FadeIn, FadeOut, LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { BottomSheet, RNHostView } from '@expo/ui';
import { StatusBar } from 'expo-status-bar';
import { modalTheme, ThemeScope, useTheme } from '@/theme';
import { useOwnly } from '@/providers/ownly-provider';
import { Icon, type IconName } from './system-icon';

export function Screen({ children, scroll = true, style, header, resetOnTabChange = false }: { children: ReactNode; scroll?: boolean; style?: ViewStyle; header?: ReactNode; resetOnTabChange?: boolean }) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabIndex = useNavigationState((state) => state.index);
  useEffect(() => {
    if (resetOnTabChange) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [resetOnTabChange, tabIndex]);
  const insets = useSafeAreaInsets();
  const { themeMode, syncError, syncing, refreshRemote } = useOwnly();
  const c = useTheme(themeMode);
  const syncNotice = syncError ? <Pressable onPress={() => void refreshRemote()} accessibilityRole="button" style={{ marginTop: 10, padding: 13, borderRadius: 14, backgroundColor: c.orangeSoft, flexDirection: 'row', alignItems: 'center', gap: 9 }}><Icon name="bolt" color={c.orange} size={17} /><Text style={{ color: c.text, fontSize: 12, lineHeight: 17, flex: 1 }}>No se han sincronizado los cambios. Toca para volver a intentarlo.</Text><Icon name="arrow" color={c.orange} size={16} /></Pressable> : syncing ? <View style={{ marginTop: 10, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 7 }}><ActivityIndicator size="small" color={c.primary} /><Text style={{ color: c.muted, fontSize: 12 }}>Sincronizando tus datos…</Text></View> : null;
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: c.background }, style]}>{header}{!header ? <View style={{ height: insets.top }} /> : null}{syncNotice}{children}</View>;
  return (
    <View style={[{ flex: 1, backgroundColor: c.background }, style]}>
      {header}
      <ScrollView ref={scrollRef} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: header ? 20 : (Platform.OS === 'android' ? insets.top : 0) + 12, paddingBottom: Math.max(insets.bottom, 16) + 28, gap: 24 }}>
        {syncNotice}
        {children}
      </ScrollView>
    </View>
  );
}

export function AppSectionHeader({ title, icon, subtitle, onAdd, onEdit, onBack, showSettings = true }: { title: string; icon: IconName; subtitle?: string; onAdd?: () => void; onEdit?: () => void; onBack?: () => void; showSettings?: boolean }) {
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
          <Text numberOfLines={onEdit ? 2 : 1} style={{ flexShrink: 1, color: '#FFFFFF', fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.45 }}>{title}</Text>
        </View>
        {subtitle ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.80)', fontSize: 13, lineHeight: 18 }}>{subtitle}</Text> : null}
      </View>
      {onEdit ? <IconButton icon="edit" label="Editar receta" onPress={onEdit} /> : onAdd ? <Pressable accessibilityRole="button" accessibilityLabel={`Añadir en ${title}`} onPress={onAdd} hitSlop={6} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' }}><Icon name="plus" size={24} color={c.onPrimary} /></Pressable> : null}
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

export function SectionTitle({ title, action, actionTone, onAction }: { title: string; action?: string; actionTone?: 'add' | 'edit'; onAction?: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    <Text style={{ color: c.text, fontSize: 18, fontWeight: '600' }}>{title}</Text>
    {action && onAction ? <Pressable onPress={onAction} hitSlop={8}><Text style={{ color: actionTone === 'add' ? c.green : actionTone === 'edit' ? c.blue : c.primary, fontSize: 14, fontWeight: '600' }}>{action}</Text></Pressable> : null}
  </View>;
}

export function Surface({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={[{ backgroundColor: c.surface, borderRadius: 16, padding: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line }, style]}>{children}</View>;
}

const rowEntering = FadeIn.duration(150).reduceMotion(ReduceMotion.System);
const rowExiting = FadeOut.duration(120).reduceMotion(ReduceMotion.System);

export function MotionRow({ children }: { children: ReactNode }) {
  return <Animated.View entering={rowEntering} exiting={rowExiting}>{children}</Animated.View>;
}

const pressEase = cubicBezier(0.23, 1, 0.32, 1);

export function IconButton({ icon, onPress, label, tone = 'surface', compact = false }: { icon: IconName; onPress: () => void; label: string; tone?: 'surface' | 'primary' | 'soft'; compact?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const backgroundColor = icon === 'close' ? c.closeBackground : icon === 'trash' && compact ? c.redSoft : icon === 'edit' ? c.blueSoft : icon === 'plus' ? c.greenSoft : tone === 'primary' ? c.primary : tone === 'soft' ? c.primarySoft : c.surface;
  const color = icon === 'close' ? c.closeForeground : icon === 'trash' && compact ? c.red : icon === 'edit' ? c.blue : icon === 'plus' ? c.green : tone === 'primary' ? c.onPrimary : c.primary;
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  return <Animated.View style={{ transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: pressEase }}><Pressable onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={compact ? 0 : 6} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: compact ? 'transparent' : backgroundColor }}>
    <View style={{ width: compact ? 40 : 48, height: compact ? 40 : 48, borderRadius: compact ? 20 : 16, backgroundColor: compact ? backgroundColor : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={compact && icon === 'trash' ? 19 : 21} color={color} />
    </View>
  </Pressable></Animated.View>;
}

export function Button({ title, onPress, icon, kind = 'primary', disabled = false, loading = false }: { title: string; onPress: () => void; icon?: IconName; kind?: 'primary' | 'secondary' | 'quiet' | 'destructive' | 'add' | 'edit'; disabled?: boolean; loading?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const bg = kind === 'add' ? c.greenSoft : kind === 'edit' ? c.blueSoft : kind === 'primary' ? c.primary : kind === 'secondary' ? c.primarySoft : kind === 'destructive' ? c.redSoft : 'transparent';
  const color = kind === 'add' ? c.green : kind === 'edit' ? c.blue : kind === 'primary' ? c.onPrimary : kind === 'destructive' ? c.red : c.primary;
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  useEffect(() => { setPressed(false); }, [disabled]);
  return <Animated.View style={{ transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: pressEase }}><Pressable accessibilityRole="button" disabled={disabled || loading} onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} pressRetentionOffset={{ top: 12, right: 12, bottom: 12, left: 12 }} style={{ minHeight: 50, paddingHorizontal: 18, borderRadius: 16, backgroundColor: bg, flexDirection: 'row', gap: 9, justifyContent: 'center', alignItems: 'center', opacity: disabled || loading ? 0.55 : 1, borderCurve: 'continuous' }}>
    {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Icon name={icon} size={18} color={color} /> : null}
    <Text style={{ color, fontSize: 15, flexShrink: 1, textAlign: 'center', fontWeight: '600' }}>{title}</Text>
  </Pressable></Animated.View>;
}

export function Field({ label, icon, accessory, containerStyle, autoGrow = false, onContentSizeChange, scrollEnabled, ...props }: TextInputProps & { label?: string; icon?: IconName; accessory?: ReactNode; containerStyle?: ViewStyle; autoGrow?: boolean }) {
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
    <View style={accessory || icon ? { minHeight: 50, flexDirection: 'row', alignItems: 'center', backgroundColor: c.surfaceAlt, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line } : undefined}>
      {icon ? <View style={{ paddingLeft: 14 }}><Icon name={icon} size={19} color={c.muted} /></View> : null}
      <TextInput placeholderTextColor={c.inputMuted} {...props} onContentSizeChange={autoGrow ? handleContentSizeChange : onContentSizeChange} scrollEnabled={autoGrow ? autoHeight >= maxAutoHeight : scrollEnabled} style={[{ minHeight: 50, backgroundColor: accessory || icon ? 'transparent' : c.surfaceAlt, color: c.inputText, borderRadius: 14, borderWidth: accessory || icon ? 0 : 1, borderColor: c.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, borderCurve: 'continuous' }, accessory || icon ? { flex: 1, paddingLeft: icon ? 9 : 14 } : undefined, props.style, autoGrow ? { height: autoHeight, minHeight: 54, maxHeight: maxAutoHeight, paddingVertical: 12 } : undefined]} />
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

export function Segmented<T extends string>({ options, value, onChange }: { options: { label: string; value: T; icon?: IconName }[]; value: T; onChange: (value: T) => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', gap: 4, backgroundColor: c.surfaceAlt, padding: 4, borderRadius: 14 }}>
    {options.map((option) => <Pressable key={option.value} accessibilityRole="tab" accessibilityState={{ selected: value === option.value }} onPress={() => onChange(option.value)} style={{ flex: 1, minHeight: 48, paddingHorizontal: 2, justifyContent: 'center', alignItems: 'center', borderRadius: 11, backgroundColor: value === option.value ? c.surface : 'transparent' }}>{option.icon ? <Icon name={option.icon} color={value === option.value ? c.primary : c.muted} size={17} /> : null}<Text style={{ color: value === option.value ? c.text : c.inputMuted, fontWeight: value === option.value ? '600' : '500', fontSize: 13, textAlign: 'center' }}>{option.label}</Text></Pressable>)}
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

export function Sheet({ visible, onClose, title, icon, children, footer, headerAction, compactClose = false }: { visible: boolean; onClose: () => void; title: string; icon?: IconName; children: ReactNode; footer?: ReactNode; headerAction?: ReactNode; compactClose?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const sheetTheme = modalTheme(c);
  const titleIcon: IconName = icon ?? (/gasto|ingreso|movimiento|dinero/i.test(title) ? 'creditCard' : /receta|comida/i.test(title) ? 'food' : /tarea|limpieza/i.test(title) ? 'calendar' : /producto|inventario/i.test(title) ? 'inventory' : /lista|compra/i.test(title) ? 'basket' : /casa|vivienda/i.test(title) ? 'house' : 'edit');

  return <BottomSheet isPresented={visible} onDismiss={onClose} snapPoints={['full']} contentPadding={0} containerColor={sheetTheme.background} scrimColor={sheetTheme.overlay}>
    <RNHostView>
      <ThemeScope theme={sheetTheme}>
        <View style={{ flex: 1, backgroundColor: sheetTheme.background }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: sheetTheme.modalDivider, backgroundColor: sheetTheme.background }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: sheetTheme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={titleIcon} size={21} color={sheetTheme.primary} />
            </View>
            <Text accessibilityRole="header" style={{ flex: 1, minWidth: 0, color: sheetTheme.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 }}>{title}</Text>
            {headerAction}
            <IconButton icon="close" label="Cerrar" onPress={onClose} compact={compactClose} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32, gap: 16 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: sheetTheme.modalDivider, backgroundColor: sheetTheme.background }}>{footer}</View> : null}
          <DialogHost enabled={visible} />
        </View>
      </ThemeScope>
    </RNHostView>
  </BottomSheet>;
}

export function EmptyState({ title, detail, icon = 'sparkle' }: { title: string; detail: string; icon?: IconName }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ alignItems: 'center', paddingVertical: 24, gap: 10 }}>
    <View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: c.primarySoft }}><Icon name={icon} size={26} color={c.primary} /></View>
    <Text style={{ color: c.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 250 }}>{detail}</Text>
  </View>;
}
