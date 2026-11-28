import { useDialog } from '@/components/dialogs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, EmptyState, Field, MotionRow, Segmented, SectionTitle, Sheet, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { modalTheme, useTheme } from '@/theme';
import type { ListItem } from '@/types';

const money = (value: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
type ListType = 'shopping' | 'wish';

export function ShoppingListPanel({ addSignal }: { addSignal: number }) {
  const showDialog = useDialog();
  const { data, addItem, updateItem, toggleItem, removeItem, updateTask } = useOwnly();
  const c = useTheme(useOwnly().themeMode);
  const [list, setList] = useState<ListType>('shopping');
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState<ListItem | null>(null);
  const previousAddSignal = useRef(addSignal);
  const entries = useMemo(() => data.items.filter((item) => item.type === list), [data.items, list]);
  const [status, setStatus] = useState<'all' | 'pending' | 'done'>('all');
  const shown = entries.filter((item) => status === 'all' || item.checked === (status === 'done'));
  const remaining = entries.filter((item) => !item.checked).length;
  const wishTotal = data.items.filter((item) => item.type === 'wish').reduce((sum, item) => sum + (item.price ?? 0), 0);

  useEffect(() => {
    if (previousAddSignal.current !== addSignal) {
      previousAddSignal.current = addSignal;
      setEditing(null);
      setSheet(true);
    }
  }, [addSignal]);

  async function save(entry: { title: string; type: ListType; price?: number; checked: boolean }): Promise<boolean> {
    try {
      if (editing) await updateItem(editing.id, { ...entry, inventoryId: editing.inventoryId, purchaseQuantity: editing.purchaseQuantity });
      else await addItem({ title: entry.title, type: entry.type, price: entry.price });
      setSheet(false);
      setEditing(null);
      return true;
    }
    catch (error) { showDialog('No se ha añadido', error instanceof Error ? error.message : 'Comprueba tu conexión.'); return false; }
  }

  function openAdd() { setEditing(null); setSheet(true); }

  function openEdit(item: ListItem) { setEditing(item); setList(item.type); setSheet(true); }

  async function toggle(id: string, value: boolean) {
    try { await toggleItem(id, value); }
    catch (error) { showDialog('No se ha actualizado', error instanceof Error ? error.message : 'Comprueba tu conexión.'); }
  }

  async function remove(id: string) {
    try { await removeItem(id); }
    catch (error) { showDialog('No se ha eliminado', error instanceof Error ? error.message : 'Comprueba tu conexión.'); }
  }

  function confirmRemove(item: ListItem) {
    showDialog('Eliminar elemento', `«${item.title}» se eliminará definitivamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { void remove(item.id); } },
    ]);
  }

  return <>
    <Segmented options={[{ label: 'La compra', value: 'shopping' }, { label: 'Mis deseos', value: 'wish' }]} value={list} onChange={setList} />

    {list === 'shopping' ? <Surface style={{ backgroundColor: c.greenSoft, gap: 6 }}>
      <Text style={{ color: c.green, fontSize: 13, fontWeight: '600' }}>Esta semana</Text>
      <Text style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>{remaining} {remaining === 1 ? 'cosa pendiente' : 'cosas pendientes'}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>Marca cada producto al meterlo en la cesta.</Text>
    </Surface> : <Surface style={{ backgroundColor: c.blueSoft, gap: 6 }}>
      <Text style={{ color: c.blue, fontSize: 13, fontWeight: '600' }}>Tu lista de deseos</Text>
      <Text style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>{money(wishTotal)}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>Guarda ideas para cuando te venga bien.</Text>
    </Surface>}

    {list === 'shopping' && data.tasks.some((task) => task.category === 'Compra') ? <View style={{ gap: 12 }}>
      <SectionTitle title="Tareas de compra" />
      <Surface style={{ paddingHorizontal: 14, paddingVertical: 5 }}>
        {data.tasks.filter((task) => task.category === 'Compra').map((task, index, tasks) => <Pressable key={task.id} accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} onPress={() => void updateTask(task.id, { ...task, completed: !task.completed }).catch((error) => showDialog('No se ha actualizado', error instanceof Error ? error.message : 'Inténtalo de nuevo.'))} style={{ minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: index === tasks.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
          <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: task.completed ? 0 : 1.5, borderColor: c.line, backgroundColor: task.completed ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{task.completed ? <Icon name="check" color="#FFFFFF" size={15} /> : null}</View>
          <Text style={{ flex: 1, color: task.completed ? c.muted : c.text, fontSize: 14, textDecorationLine: task.completed ? 'line-through' : 'none' }}>{task.title}</Text>
          {task.dueDate ? <Text style={{ color: c.muted, fontSize: 11 }}>{new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(`${task.dueDate}T12:00:00`))}</Text> : null}
        </Pressable>)}
      </Surface>
    </View> : null}

    <View style={{ gap: 12 }}>
      <SectionTitle title={list === 'shopping' ? 'Productos' : 'Más adelante'} action={entries.length ? 'Añadir' : undefined} actionTone="add" onAction={() => setSheet(true)} />
      {entries.length ? <Segmented options={[{ label: 'Todos', value: 'all', icon: 'filter' }, { label: 'Pendientes', value: 'pending', icon: 'clock' }, { label: 'Marcados', value: 'done', icon: 'check' }]} value={status} onChange={setStatus} /> : null}
      {shown.length ? <Surface style={{ padding: 6, gap: 2 }}>
        {shown.map((item) => <MotionRow key={item.id}><View style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 15 }}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: item.checked }} accessibilityLabel={`${item.checked ? 'Desmarcar' : 'Marcar'} ${item.title}`} onPress={() => void toggle(item.id, !item.checked)} style={{ width: 42, height: 48, justifyContent: 'center' }}><View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: item.checked ? 0 : 1.6, borderColor: c.line, backgroundColor: item.checked ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{item.checked ? <Icon name="check" color={c.onPrimary} size={17} /> : null}</View></Pressable>
          <Pressable onPress={() => void toggle(item.id, !item.checked)} style={{ flex: 1, minHeight: 50, justifyContent: 'center', gap: 4 }}><Text style={{ color: item.checked ? c.muted : c.text, fontSize: 15, fontWeight: '500', textDecorationLine: item.checked ? 'line-through' : 'none' }}>{item.title}</Text>{item.inventoryId ? <Text style={{ color: c.green, fontSize: 12 }}>Inventario · +{item.purchaseQuantity ?? 1} al marcar comprado</Text> : item.type === 'wish' && item.price ? <Text style={{ color: c.muted, fontSize: 13 }}>{money(item.price)}</Text> : null}</Pressable>
          {item.type === 'wish' ? <Icon name="heart" color={c.primary} size={19} /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${item.title}`} hitSlop={7} onPress={() => openEdit(item)} style={{ width: 38, height: 48, justifyContent: 'center', alignItems: 'center' }}><Icon name="edit" color={c.blue} size={17} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${item.title}`} hitSlop={8} onPress={() => confirmRemove(item)} style={{ width: 38, height: 48, justifyContent: 'center', alignItems: 'center' }}><Icon name="trash" color={c.red} size={18} /></Pressable>
        </View></MotionRow>)}
      </Surface> : <Surface><EmptyState icon={list === 'shopping' ? 'basket' : 'heart'} title={entries.length ? 'Sin elementos en este filtro' : list === 'shopping' ? 'Tu cesta empieza aquí' : 'Guarda algo que te guste'} detail={entries.length ? 'Cambia el estado para ver más elementos.' : list === 'shopping' ? 'Añade lo que necesitas para tu próxima compra.' : 'Ideas de casa, caprichos y cosas para más adelante.'} /></Surface>}
    </View>

    <ItemSheet key={editing?.id ?? `new-${list}`} visible={sheet} type={list} initial={editing ?? undefined} onClose={() => { setSheet(false); setEditing(null); }} onSave={save} />
  </>;
}

function ItemSheet({ visible, type, initial, onClose, onSave }: { visible: boolean; type: ListType; initial?: ListItem; onClose: () => void; onSave: (entry: { title: string; type: ListType; price?: number; checked: boolean }) => Promise<boolean> }) {
  const c = modalTheme(useTheme(useOwnly().themeMode));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : '');
  const [saving, setSaving] = useState(false);
  return <Sheet visible={visible} onClose={onClose} title={initial ? 'Editar elemento' : type === 'shopping' ? 'Añadir producto' : 'Añadir deseo'}>
    <View style={{ gap: 16 }}>
      <Field label="¿Qué quieres guardar? *" value={title} onChangeText={setTitle} placeholder={type === 'shopping' ? 'Ej. Tomates' : 'Ej. Una lámpara para el salón'} returnKeyType="next" />
      {type === 'wish' ? <Field label="Precio aproximado (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" /> : null}
      <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>{type === 'shopping' ? 'Se quedará en tu lista hasta que lo marques como comprado.' : 'Puedes volver a esta lista cuando quieras.'}</Text>
      <Button title={initial ? 'Guardar cambios' : 'Guardar'} icon="save" loading={saving} disabled={!title.trim()} onPress={async () => { setSaving(true); const saved = await onSave({ title: title.trim(), type, price: Number(price.replace(',', '.')) || undefined, checked: initial?.checked ?? false }); setSaving(false); if (saved) { setTitle(''); setPrice(''); } }} />
    </View>
  </Sheet>;
}
