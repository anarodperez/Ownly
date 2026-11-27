import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { AppSectionHeader, Button, Field, MotionRow, Screen, SectionTitle, Segmented, Sheet, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { TransactionForm } from './inicio';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';
import type { Transaction } from '@/types';

const money = (value: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
type Filter = 'Todos' | 'Gastos' | 'Ingresos';

export default function FinanceScreen() {
  const { data, addTransaction, updateTransaction, removeTransaction } = useOwnly();
  const c = useTheme(useOwnly().themeMode);
  const [filter, setFilter] = useState<Filter>('Todos');
  const [sheet, setSheet] = useState(false);
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const monthTx = useMemo(() => data.transactions.filter((item) => {
    const date = new Date(item.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }), [data.transactions]);
  const expenses = monthTx.filter((item) => item.kind === 'expense');
  const income = monthTx.filter((item) => item.kind === 'income').reduce((sum, item) => sum + item.amount, 0);
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const maxCategory = Math.max(1, ...expenses.reduce((map, item) => map.set(item.category, (map.get(item.category) ?? 0) + item.amount), new Map<string, number>()).values());
  const shown = [...monthTx].filter((item) => filter === 'Todos' || item.kind === (filter === 'Gastos' ? 'expense' : 'income')).sort((a, b) => +new Date(b.date) - +new Date(a.date));

  async function save(entry: Omit<Transaction, 'id'>) {
    try {
      if (editing) await updateTransaction(editing.id, entry);
      else await addTransaction(entry);
      setSheet(false);
      setEditing(null);
    }
    catch (error) { Alert.alert('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión y vuelve a intentarlo.'); }
  }

  function edit(transaction: Transaction) {
    setEditing(transaction);
    setKind(transaction.kind);
    setSheet(true);
  }

  function confirmRemove(transaction: Transaction) {
    Alert.alert('Eliminar movimiento', `«${transaction.title}» se eliminará definitivamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        void removeTransaction(transaction.id).catch((error) => Alert.alert('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.'));
      } },
    ]);
  }

  return <Screen header={<AppSectionHeader title="Dinero" icon="wallet" subtitle="Todo claro, mes a mes." onAdd={() => { setKind('expense'); setEditing(null); setSheet(true); }} />}>
    <Surface style={{ gap: 20, padding: 21 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ gap: 5 }}><Text style={{ color: c.muted, fontSize: 14 }}>Gastos de este mes</Text><Text style={{ color: c.text, fontSize: 31, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] }} selectable>{money(spent)}</Text></View>
        <View style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, backgroundColor: c.greenSoft }}><Text style={{ color: c.green, fontWeight: '600', fontSize: 13 }}>+ {money(income)}</Text></View>
      </View>
      <View style={{ height: 8, backgroundColor: c.surfaceAlt, borderRadius: 8, overflow: 'hidden' }}><View style={{ width: `${Math.min(100, income ? spent / income * 100 : 0)}%`, height: '100%', backgroundColor: c.primary, borderRadius: 8 }} /></View>
      <Text style={{ color: c.muted, fontSize: 13 }}>{income ? `${Math.round(spent / income * 100)}% de tus ingresos registrados` : 'Añade tu primer ingreso para ver el resumen.'}</Text>
    </Surface>

    <View style={{ gap: 14 }}>
      <SectionTitle title="En qué se va" />
      {expenses.length ? <Surface style={{ paddingHorizontal: 17, paddingVertical: 9 }}>
        {[...expenses.reduce((map, item) => map.set(item.category, (map.get(item.category) ?? 0) + item.amount), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).map(([category, total]) => <CategoryRow key={category} category={category} total={total} max={maxCategory} />)}
      </Surface> : <Surface><Text style={{ color: c.muted }}>Cuando registres gastos, aquí verás el reparto por categoría.</Text></Surface>}
    </View>

    <View style={{ gap: 14 }}>
      <SectionTitle title="Movimientos" />
      <Segmented options={[{ label: 'Todos', value: 'Todos' }, { label: 'Gastos', value: 'Gastos' }, { label: 'Ingresos', value: 'Ingresos' }]} value={filter} onChange={setFilter} />
      {shown.length ? <Surface style={{ paddingVertical: 2, paddingHorizontal: 16 }}>{shown.map((item, index) => <MotionRow key={item.id}><MovementRow transaction={item} last={index === shown.length - 1} onEdit={() => edit(item)} onRemove={() => confirmRemove(item)} /></MotionRow>)}</Surface> : <Surface><Text style={{ color: c.muted, textAlign: 'center', padding: 12 }}>Aún no hay movimientos en este filtro.</Text></Surface>}
    </View>

    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}><Button title="Añadir gasto" icon="expense" onPress={() => { setKind('expense'); setSheet(true); }} /></View>
      <View style={{ flex: 1 }}><Button title="Añadir ingreso" icon="income" kind="secondary" onPress={() => { setKind('income'); setSheet(true); }} /></View>
    </View>
    <Sheet visible={sheet} onClose={() => { setSheet(false); setEditing(null); }} title={editing ? 'Editar movimiento' : kind === 'expense' ? 'Añadir gasto' : 'Añadir ingreso'}><TransactionForm key={editing?.id ?? `new-${kind}`} kind={kind} initial={editing ?? undefined} onSave={save} onCancel={() => { setSheet(false); setEditing(null); }} /></Sheet>
  </Screen>;
}

function CategoryRow({ category, total, max }: { category: string; total: number; max: number }) {
  const c = useTheme(useOwnly().themeMode);
  const categories: Record<string, 'rent' | 'bolt' | 'water' | 'groceries' | 'transport' | 'receipt'> = { Vivienda: 'rent', Luz: 'bolt', Gas: 'bolt', Suministros: 'bolt', Agua: 'water', Internet: 'receipt', Comida: 'groceries', Transporte: 'transport' };
  return <View style={{ minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
    <View style={{ width: 38, height: 38, backgroundColor: c.primarySoft, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Icon name={categories[category] ?? 'receipt'} color={c.primary} size={19} /></View>
    <View style={{ flex: 1, gap: 7 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{category}</Text><Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{money(total)}</Text></View><View style={{ height: 5, backgroundColor: c.surfaceAlt, borderRadius: 5 }}><View style={{ width: `${Math.max(6, total / max * 100)}%`, backgroundColor: c.primary, borderRadius: 5, height: 5 }} /></View></View>
  </View>;
}

function MovementRow({ transaction, last, onEdit, onRemove }: { transaction: Transaction; last: boolean; onEdit: () => void; onRemove: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  const incoming = transaction.kind === 'income';
  return <View style={{ minHeight: 76, flexDirection: 'row', gap: 8, alignItems: 'center', borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: incoming ? c.greenSoft : c.surfaceAlt }}><Icon name={incoming ? 'income' : 'expense'} color={incoming ? c.green : c.muted} size={19} /></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${transaction.title}`} onPress={onEdit} style={{ flex: 1, minHeight: 60, justifyContent: 'center', gap: 4 }}><Text numberOfLines={1} style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{transaction.title}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{transaction.category} · {new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(transaction.date))}</Text></Pressable>
    <Text style={{ color: incoming ? c.green : c.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{incoming ? '+' : '−'}{money(transaction.amount)}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${transaction.title}`} onPress={onRemove} hitSlop={6} style={{ width: 40, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" color={c.red} size={18} /></Pressable>
  </View>;
}
