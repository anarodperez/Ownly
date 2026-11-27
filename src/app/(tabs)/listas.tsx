import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { AppSectionHeader, Button, EmptyState, Field, Screen, SectionTitle, Segmented, Sheet, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { ShoppingListPanel } from '@/components/shopping-list-panel';
import { useOwnly } from '@/providers/ownly-provider';
import { modalTheme, useTheme } from '@/theme';
import type { HomeTask, HomeTaskCategory } from '@/types';

type Area = 'shopping' | 'tasks' | 'cleaning' | 'calendar';
const categories: HomeTaskCategory[] = ['Limpieza', 'Mantenimiento', 'Compra', 'Personal', 'Otro'];
const categoryIcon: Record<HomeTaskCategory, 'broom' | 'maintenance' | 'basket' | 'account' | 'dots'> = {
  Limpieza: 'broom', Mantenimiento: 'maintenance', Compra: 'basket', Personal: 'account', Otro: 'dots',
};
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayKey = () => dateKey(new Date());

export default function ListsScreen() {
  const { data, addTask, updateTask, removeTask, themeMode } = useOwnly();
  const c = useTheme(themeMode);
  const [area, setArea] = useState<Area>('shopping');
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState<HomeTask | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [shoppingAddSignal, setShoppingAddSignal] = useState(0);
  const [viewMonth, setViewMonth] = useState(() => { const date = new Date(); date.setDate(1); return date; });
  const tasks = useMemo(() => [...data.tasks].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')), [data.tasks]);
  const monthDays = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1, 12);
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(first);
      date.setDate(first.getDate() + index);
      return date;
    });
  }, [viewMonth]);

  async function saveTask(entry: Omit<HomeTask, 'id'>) {
    try {
      if (editing) await updateTask(editing.id, entry);
      else await addTask(entry);
      setSheet(false);
      setEditing(null);
    } catch (error) {
      Alert.alert('No se ha guardado la tarea', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    }
  }

  function openNew() { setEditing(null); setSheet(true); }
  function addFromHeader() {
    if (area === 'shopping') { setShoppingAddSignal((value) => value + 1); return; }
    setEditing(null);
    setSheet(true);
  }
  function shiftMonth(amount: number) {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
    setSelectedDate((current) => shiftMonthDate(current, amount));
  }
  function confirmDelete(task: HomeTask) {
    Alert.alert('Eliminar tarea', `Se eliminará «${task.title}» definitivamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { void removeTask(task.id).catch((error) => Alert.alert('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.')); } },
    ]);
  }

  async function toggleTask(task: HomeTask) {
    try { await updateTask(task.id, { ...task, completed: !task.completed }); }
    catch (error) { Alert.alert('No se ha actualizado', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
  }

  const visibleTasks = area === 'cleaning'
    ? tasks.filter((task) => task.category === 'Limpieza')
    : area === 'calendar'
      ? tasks.filter((task) => task.dueDate === selectedDate)
      : tasks;
  const sectionInfo = {
    shopping: { title: 'Compra', icon: 'basket' as const, subtitle: 'Tu compra y lo que tienes pendiente.' },
    tasks: { title: 'Tareas', icon: 'tasks' as const, subtitle: 'Organiza lo que tienes por hacer.' },
    cleaning: { title: 'Limpieza', icon: 'broom' as const, subtitle: 'Rutinas de limpieza de la casa.' },
    calendar: { title: 'Calendario', icon: 'calendar' as const, subtitle: 'Planifica tus días de un vistazo.' },
  }[area];

  return <Screen header={<AppSectionHeader title={sectionInfo.title} icon={sectionInfo.icon} subtitle={sectionInfo.subtitle} onAdd={addFromHeader} />}>
    <Segmented options={[{ label: 'Compra', value: 'shopping' }, { label: 'Tareas', value: 'tasks' }, { label: 'Limpieza', value: 'cleaning' }, { label: 'Calendario', value: 'calendar' }]} value={area} onChange={setArea} />

    {area === 'shopping' ? <ShoppingListPanel addSignal={shoppingAddSignal} /> : null}

    {area === 'tasks' ? <Surface style={{ gap: 7, backgroundColor: c.blueSoft }}>
      <Text style={{ color: c.primary, fontSize: 13, fontWeight: '600' }}>Tu semana</Text>
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{tasks.filter((task) => !task.completed).length} tareas pendientes</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>Las tareas de limpieza también aparecen en su propio apartado.</Text>
    </Surface> : null}

    {area === 'cleaning' ? <Surface style={{ gap: 7, backgroundColor: c.greenSoft }}>
      <Text style={{ color: c.green, fontSize: 13, fontWeight: '600' }}>Rutina de casa</Text>
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{visibleTasks.filter((task) => !task.completed).length} pendientes · {visibleTasks.filter((task) => task.completed).length} hechas</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>Añade una tarea y elige «Limpieza» para verla aquí también.</Text>
    </Surface> : null}

    {area === 'calendar' ? <View style={{ gap: 13 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mes anterior" onPress={() => shiftMonth(-1)} style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: c.surfaceAlt }}><Icon name="back" color={c.primary} /></Pressable>
        <View style={{ alignItems: 'center', gap: 3 }}><Text style={{ color: c.text, fontSize: 18, fontWeight: '700', textTransform: 'capitalize' }}>{new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(viewMonth)}</Text><Pressable accessibilityRole="button" onPress={() => { const now = new Date(); setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1, 12)); setSelectedDate(todayKey()); }}><Text style={{ color: c.primary, fontSize: 12, fontWeight: '600' }}>Ir a hoy</Text></Pressable></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mes siguiente" onPress={() => shiftMonth(1)} style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: c.surfaceAlt }}><Icon name="arrow" color={c.primary} /></Pressable>
      </View>
      <Surface style={{ paddingHorizontal: 8, paddingTop: 12, paddingBottom: 10, gap: 7 }}>
        <View style={{ flexDirection: 'row' }}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day, index) => <Text key={`${day}-${index}`} style={{ flex: 1, color: c.muted, fontSize: 12, fontWeight: '700', textAlign: 'center', paddingVertical: 6 }}>{day}</Text>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{monthDays.map((date) => {
        const key = dateKey(date);
        const dayTasks = tasks.filter((task) => task.dueDate === key && !task.completed);
        const selected = key === selectedDate;
        const inMonth = date.getMonth() === viewMonth.getMonth();
        const today = key === todayKey();
        return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${formatFullDate(key)}${dayTasks.length ? `, ${dayTasks.length} tareas` : ''}`} onPress={() => { setSelectedDate(key); if (!inMonth) setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1, 12)); }} style={{ width: `${100 / 7}%`, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <View style={{ width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.primary : today ? c.blueSoft : 'transparent', borderWidth: today && !selected ? 1 : 0, borderColor: c.blue }}><Text style={{ color: selected ? c.onPrimary : inMonth ? c.text : c.muted, opacity: inMonth ? 1 : 0.43, fontSize: 14, fontWeight: selected || today ? '700' : '500' }}>{date.getDate()}</Text></View>
          <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>{dayTasks.slice(0, 3).map((task, index) => <View key={`${task.id}-${index}`} style={{ width: 4, height: 4, borderRadius: 3, backgroundColor: categoryDot(task.category, c.primary, c.blue, c.green) }} />)}</View>
        </Pressable>;
      })}</View>
      </Surface>
      <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}><CalendarLegend color={c.primary} label="Tareas" /><CalendarLegend color={c.green} label="Limpieza" /><CalendarLegend color={c.blue} label="Compra / otros" /></View>
      <SectionTitle title={formatFullDate(selectedDate)} action="Añadir" onAction={() => { setEditing(null); setSheet(true); }} />
    </View> : area !== 'shopping' ? <SectionTitle title={sectionInfo.title} action="Añadir" onAction={openNew} /> : null}

    {area !== 'shopping' && visibleTasks.length ? <Surface style={{ paddingHorizontal: 12, paddingVertical: 4 }}>
      {visibleTasks.map((task, index) => <TaskRow key={task.id} task={task} last={index === visibleTasks.length - 1} onToggle={() => void toggleTask(task)} onEdit={() => { setEditing(task); setSheet(true); }} onDelete={() => confirmDelete(task)} />)}
    </Surface> : area !== 'shopping' && <Surface><EmptyState icon={area === 'cleaning' ? 'broom' : area === 'calendar' ? 'calendar' : 'tasks'} title={area === 'calendar' ? 'Día despejado' : area === 'cleaning' ? 'Aún no hay tareas de limpieza' : 'Sin tareas pendientes'} detail={area === 'calendar' ? 'Las tareas con fecha aparecerán aquí. Puedes elegir otro día o añadir una.' : 'Añade una tarea y elige su categoría para tenerla organizada.'} /></Surface>}

    {area !== 'shopping' ? <TaskSheet key={editing?.id ?? `new-${area}`} visible={sheet} initial={editing ?? undefined} initialDate={area === 'calendar' ? selectedDate : ''} initialCategory={area === 'cleaning' ? 'Limpieza' : 'Otro'} onClose={() => { setSheet(false); setEditing(null); }} onSave={saveTask} /> : null}
  </Screen>;
}

function TaskRow({ task, last, onToggle, onEdit, onDelete }: { task: HomeTask; last: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} accessibilityLabel={`${task.completed ? 'Marcar pendiente' : 'Marcar hecha'}: ${task.title}`} onPress={onToggle} style={{ width: 42, minHeight: 54, justifyContent: 'center', alignItems: 'flex-start' }}><View style={{ width: 23, height: 23, borderRadius: 8, borderWidth: task.completed ? 0 : 1.5, borderColor: c.line, backgroundColor: task.completed ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{task.completed ? <Icon name="check" color="#FFFFFF" size={16} /> : null}</View></Pressable>
    <Pressable onPress={onEdit} style={{ flex: 1, minHeight: 58, justifyContent: 'center', gap: 5 }}><Text style={{ color: task.completed ? c.muted : c.text, fontSize: 14, fontWeight: '600', textDecorationLine: task.completed ? 'line-through' : 'none' }}>{task.title}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name={categoryIcon[task.category]} size={14} color={c.primary} /><Text style={{ color: c.muted, fontSize: 12 }}>{task.category}{task.dueDate ? ` · ${formatDate(task.dueDate)}` : ''}</Text></View></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar tarea ${task.title}`} onPress={onDelete} hitSlop={8} style={{ width: 38, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" color={c.red} size={18} /></Pressable>
  </View>;
}

function TaskSheet({ visible, initial, initialDate, initialCategory, onClose, onSave }: { visible: boolean; initial?: HomeTask; initialDate: string; initialCategory: HomeTaskCategory; onClose: () => void; onSave: (entry: Omit<HomeTask, 'id'>) => Promise<void> }) {
  const c = modalTheme(useTheme(useOwnly().themeMode));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<HomeTaskCategory>(initial?.category ?? initialCategory);
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? initialDate);
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const invalidDate = Boolean(dueDate && !isValidDate(dueDate));
  return <Sheet visible={visible} onClose={onClose} title={initial ? 'Editar tarea' : 'Nueva tarea'}>
    <View style={{ gap: 14 }}>
      <Field label="Tarea" value={title} onChangeText={setTitle} placeholder="Ej. Limpiar el baño" />
      <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>Categoría</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{categories.map((option) => <Pressable key={option} onPress={() => setCategory(option)} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 13, backgroundColor: category === option ? c.primarySoft : c.surfaceAlt }}><Icon name={categoryIcon[option]} size={16} color={category === option ? c.primary : c.inputText} /><Text style={{ color: category === option ? c.primary : c.inputText, fontSize: 12, fontWeight: '600' }}>{option}</Text></Pressable>)}</View>
      <Field label="Fecha (AAAA-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="Opcional" />
      {invalidDate ? <Text style={{ color: c.red, fontSize: 12 }}>Escribe una fecha válida, por ejemplo 2026-12-24.</Text> : null}
      <Field label="Notas" value={notes} onChangeText={setNotes} placeholder="Detalles, frecuencia, productos…" multiline textAlignVertical="top" style={{ minHeight: 78 }} />
      <Button title={initial ? 'Guardar cambios' : 'Crear tarea'} icon={initial ? 'check' : 'plus'} loading={saving} disabled={!title.trim() || invalidDate} onPress={async () => { setSaving(true); try { await onSave({ title: title.trim(), category, dueDate: dueDate || undefined, notes: notes.trim(), completed: initial?.completed ?? false }); } finally { setSaving(false); } }} />
    </View>
  </Sheet>;
}

function formatDate(value: string) {
  if (!value) return 'Sin fecha';
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(date).replace('.', '');
}

function formatFullDate(value: string) {
  return new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${value}T12:00:00`));
}

function shiftMonthDate(value: string, amount: number) {
  const date = new Date(`${value}T12:00:00`);
  return dateKey(new Date(date.getFullYear(), date.getMonth() + amount, 1, 12));
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.valueOf()) && dateKey(date) === value;
}

function categoryDot(category: HomeTaskCategory, taskColor: string, blueColor: string, cleaningColor: string) {
  return category === 'Limpieza' ? cleaningColor : category === 'Compra' ? blueColor : taskColor;
}

function CalendarLegend({ color, label }: { color: string; label: string }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 5, backgroundColor: color }} /><Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text></View>;
}
