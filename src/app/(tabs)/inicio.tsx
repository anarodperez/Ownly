import { DateField, localDateKey } from '@/components/date-field';
import { useDialog } from '@/components/dialogs';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppSectionHeader, Button, Field, Screen, SectionTitle, Surface, Sheet } from '@/components/primitives';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';
import type { Transaction } from '@/types';

const money = (value: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date());

export default function HomeScreen() {
  const showDialog = useDialog();
  const { data, addTransaction, themeMode } = useOwnly();
  const c = useTheme(themeMode);
  const router = useRouter();
  const [sheet, setSheet] = useState(false);
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const monthTx = useMemo(() => data.transactions.filter((item) => {
    const date = new Date(item.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }), [data.transactions]);
  const spent = monthTx.filter((item) => item.kind === 'expense').reduce((sum, item) => sum + item.amount, 0);
  const income = monthTx.filter((item) => item.kind === 'income').reduce((sum, item) => sum + item.amount, 0);
  const balance = income - spent;
  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(today);
  const datePrefix = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  const due = data.tasks.filter((task) => !task.completed && task.dueDate && task.dueDate <= datePrefix);
  const shopping = data.items.filter((item) => item.type === 'shopping' && !item.checked).length;
  const lowStock = data.inventory.filter((item) => item.quantity <= item.minQuantity).length;

  async function save(entry: Omit<Transaction, 'id'>) {
    try { await addTransaction(entry); setSheet(false); }
    catch (error) { showDialog('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión y vuelve a intentarlo.'); }
  }

  return <Screen resetOnTabChange header={<AppSectionHeader title="Inicio" icon="dashboard" subtitle={dateLabel} onAdd={() => { setKind('expense'); setSheet(true); }} />}>

    <Surface style={{ padding: 22, backgroundColor: c.primary, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.onPrimary, opacity: 0.84, fontSize: 14, fontWeight: '600' }}>Balance del mes</Text>
        <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' }}><Text style={{ color: c.onPrimary, fontSize: 12, fontWeight: '600' }}>{monthName}</Text></View>
      </View>
      <Text style={{ color: c.onPrimary, fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6 }} selectable>{money(balance)}</Text>
      <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.2)' }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ gap: 6 }}><Text style={{ color: c.onPrimary, opacity: 0.8, fontSize: 13 }}>Ingresos</Text><Text style={{ color: c.onPrimary, fontSize: 16, fontWeight: '600' }}>{money(income)}</Text></View>
        <View style={{ gap: 6, alignItems: 'flex-end' }}><Text style={{ color: c.onPrimary, opacity: 0.8, fontSize: 13 }}>Gastos</Text><Text style={{ color: c.onPrimary, fontSize: 16, fontWeight: '600' }}>{money(spent)}</Text></View>
      </View>
    </Surface>

    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ flex: 1 }}><Button title="Añadir gasto" icon="expense" kind="add" onPress={() => { setKind('expense'); setSheet(true); }} /></View>
      <View style={{ flex: 1 }}><Button title="Añadir ingreso" icon="income" kind="add" onPress={() => { setKind('income'); setSheet(true); }} /></View>
    </View>

    <View style={{ gap: 10 }}>
      <SectionTitle title="Agenda de casa" action="Calendario" onAction={() => router.navigate({ pathname: '/(tabs)/listas', params: { area: 'calendar' } })} />
      <Surface style={{ paddingHorizontal: 15, paddingVertical: 2 }}>
        <Shortcut icon="tasks" title="Tareas de hoy y atrasadas" detail={due.length ? due.length + ' pendientes' : 'Todo al día'} onPress={() => router.navigate({ pathname: '/(tabs)/listas', params: { area: 'tasks' } })} />
        <Shortcut icon="basket" title="Lista de la compra" detail={shopping ? shopping + ' pendientes' : 'Lista al día'} onPress={() => router.navigate({ pathname: '/(tabs)/listas', params: { area: 'shopping' } })} />
        <Shortcut icon="inventory" title="Inventario" detail={lowStock ? lowStock + ' para reponer' : 'Ver existencias'} onPress={() => router.navigate({ pathname: '/(tabs)/casa', params: { section: 'inventory' } })} />
        <Shortcut icon="food" title="Recetario" detail={data.recipes.length ? data.recipes.length + ' guardadas' : 'Crear una receta'} onPress={() => router.navigate('/(tabs)/comidas')} last />
      </Surface>
    </View>

    {data.transactions.length ? <View style={{ gap: 10 }}>
      <SectionTitle title="Últimos movimientos" action="Ver todos" onAction={() => router.navigate('/(tabs)/finanzas')} />
      <Surface style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {data.transactions.slice(0, 4).map((transaction, index) => <TransactionRow key={transaction.id} transaction={transaction} last={index === Math.min(3, data.transactions.length - 1)} />)}
      </Surface>
    </View> : null}

    <Sheet visible={sheet} onClose={() => setSheet(false)} title={kind === 'expense' ? 'Añadir gasto' : 'Añadir ingreso'}>
      <TransactionForm key={`${sheet}-${kind}`} kind={kind} onSave={save} />
    </Sheet>
  </Screen>;
}

function Shortcut({ icon, title, detail, onPress, last }: { icon: IconName; title: string; detail: string; onPress: () => void; last?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 8, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line, backgroundColor: pressed ? c.surfaceAlt : c.surface })}>
    <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={c.primary} /></View>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>{detail}</Text>
    </View>
    <Icon name="chevronRight" size={19} color={c.muted} />
  </Pressable>;
}

function TransactionRow({ transaction, last }: { transaction: Transaction; last: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  const positive = transaction.kind === 'income';
  const icon = transaction.category === 'Vivienda' ? 'rent' : ['Luz', 'Gas', 'Suministros'].includes(transaction.category) ? 'bolt' : transaction.category === 'Agua' ? 'water' : transaction.category === 'Transporte' ? 'transport' : transaction.category === 'Comida' ? 'groceries' : positive ? 'income' : 'receipt';
  const tint = transaction.category === 'Vivienda' ? c.primarySoft : positive ? c.greenSoft : c.surfaceAlt;
  const iconColor = transaction.category === 'Vivienda' ? c.primary : positive ? c.green : c.muted;
  return <View style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={iconColor} size={20} /></View>
    <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{transaction.title}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{transaction.category} · {new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(transaction.date))}</Text></View>
    <Text style={{ color: positive ? c.green : c.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{positive ? '+' : '−'}{money(transaction.amount)}</Text>
  </View>;
}

export function TransactionForm({ kind, initial, onSave }: { kind: 'expense' | 'income'; initial?: Transaction; onSave: (entry: Omit<Transaction, 'id'>) => Promise<void> }) {
  const c = useTheme(useOwnly().themeMode);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(() => localDateKey(initial ? new Date(initial.date) : new Date()));
  const [category, setCategory] = useState<Transaction['category']>(kind === 'income' ? 'Nómina' : 'Comida');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setTitle(initial?.title ?? '');
    setAmount(initial ? String(initial.amount) : '');
    if (initial) setCategory(initial.category);
  }, [initial?.id]);
  useEffect(() => { setCategory(kind === 'income' ? 'Nómina' : 'Comida'); }, [kind]);
  const categories: Transaction['category'][] = kind === 'income' ? ['Nómina', 'Otros'] : ['Vivienda', 'Luz', 'Agua', 'Gas', 'Internet', 'Comida', 'Transporte', 'Salud', 'Ocio', 'Otros'];
  return <View style={{ gap: 16 }}>
    <Field label="Concepto *" value={title} onChangeText={setTitle} placeholder="Ej. Compra semanal" returnKeyType="next" />
    <DateField label="Fecha del movimiento" value={entryDate} onChange={setEntryDate} />
    <Field label="Cantidad (€) *" value={amount} onChangeText={setAmount} placeholder="0,00" keyboardType="decimal-pad" />
    <View style={{ gap: 9 }}><Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>Categoría</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: category === item ? c.primarySoft : c.surfaceAlt }}><Text style={{ color: category === item ? c.primary : c.inputText, fontSize: 13, fontWeight: '600' }}>{item}</Text></Pressable>)}</View></View>
    <Button title={initial ? 'Guardar cambios' : 'Guardar'} icon="save" loading={saving} disabled={!title.trim() || !Number.isFinite(Number(amount.replace(',', '.'))) || Number(amount.replace(',', '.')) <= 0} onPress={async () => { setSaving(true); await onSave({ title: title.trim(), amount: Number(amount.replace(',', '.')), category, kind, date: initial && localDateKey(new Date(initial.date)) === entryDate ? initial.date : new Date(entryDate + 'T12:00:00').toISOString() }); setSaving(false); }} />
  </View>;
}
