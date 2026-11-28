import { useDialog } from '@/components/dialogs';
import { DateField } from '@/components/date-field';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import { AppSectionHeader, Button, EmptyState, Field, Screen, SectionTitle, Segmented, Sheet, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { modalTheme, useTheme } from '@/theme';
import type { Home, InventoryItem } from '@/types';

export default function HomeDetailsScreen() {
  const showDialog = useDialog();
  const { data, addHomePhoto, removeHomePhoto, deleteHome, themeMode, addInventoryItem, updateInventoryItem, removeInventoryItem, addInventoryToShopping } = useOwnly();
  const c = useTheme(themeMode);
  const [edit, setEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<'home' | 'inventory'>('home');
  useEffect(() => {
    if (params.section === 'inventory' || params.section === 'home') setSection(params.section);
  }, [params.section]);
  const [inventorySheet, setInventorySheet] = useState(false);
  const [editingInventory, setEditingInventory] = useState<InventoryItem | null>(null);
  const imageTarget = useRef<ComponentRef<typeof View>>(null);
  const home = data.home;

  async function saveInventory(entry: Omit<InventoryItem, 'id'>) {
    try {
      if (editingInventory) await updateInventoryItem(editingInventory.id, entry);
      else await addInventoryItem(entry);
      setInventorySheet(false);
      setEditingInventory(null);
    } catch (error) { showDialog('No se ha guardado el producto', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
  }

  function confirmRemoveInventory(item: InventoryItem) {
    showDialog('Eliminar del inventario', `Se eliminará «${item.name}» y dejará de estar enlazado con la lista de la compra.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { void removeInventoryItem(item.id).catch((error) => showDialog('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.')); } },
    ]);
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.84 });
    if (result.canceled) return;
    try {
      const asset = result.assets[0];
      await addHomePhoto({ id: `local-${Date.now()}`, uri: asset.uri, caption: asset.fileName?.replace(/\.[^.]+$/, '') || 'Mi casa' }, asset.uri);
    } catch (error) {
      showDialog('No se ha guardado la foto', error instanceof Error ? error.message : 'Comprueba la conexión y vuelve a intentarlo.');
    }
  }

  function confirmRemove(id: string) {
    showDialog('Eliminar foto', 'La foto y su archivo se eliminarán definitivamente.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { void removeHomePhoto(id).catch((error) => showDialog('No se ha podido eliminar', error.message)); } },
    ]);
  }

  function confirmDeleteHome() {
    showDialog('Eliminar vivienda', 'Se borrarán definitivamente los datos de esta vivienda y todas sus fotos.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar todo', style: 'destructive', onPress: () => {
        setDeleting(true);
        void deleteHome().catch((error) => showDialog('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.')).finally(() => setDeleting(false));
      } },
    ]);
  }

  return <Screen resetOnTabChange header={<AppSectionHeader title={section === 'home' ? 'Vivienda' : 'Inventario'} icon={section === 'home' ? 'house' : 'inventory'} subtitle={section === 'home' ? 'Tu espacio, con todo en su sitio.' : 'Lo que tienes y lo que toca reponer.'} onAdd={section === 'home' ? () => void pickImage() : () => { setEditingInventory(null); setInventorySheet(true); }} />}>
    <Segmented options={[{ label: 'Vivienda', value: 'home' }, { label: `Inventario${data.inventory.length ? ` · ${data.inventory.length}` : ''}`, value: 'inventory' }]} value={section} onChange={(next) => { setSection(next); router.setParams({ section: next }); }} />
    {section === 'inventory' ? <InventorySection inventory={data.inventory} shoppingItems={data.items} onAdd={() => { setEditingInventory(null); setInventorySheet(true); }} onEdit={(item) => { setEditingInventory(item); setInventorySheet(true); }} onDelete={confirmRemoveInventory} onAddToShopping={(item) => { void addInventoryToShopping(item).catch((error) => showDialog('No se ha añadido a la compra', error instanceof Error ? error.message : 'Inténtalo de nuevo.')); }} /> : <>
    <Surface style={{ padding: 0, overflow: 'hidden' }}>
      {home.photos[0] ? <BlurTargetView ref={imageTarget} style={{ width: '100%', height: 205, backgroundColor: c.surfaceAlt }}><Image source={{ uri: home.photos[0].uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /></BlurTargetView> : <View style={{ height: 190, backgroundColor: c.primarySoft, justifyContent: 'center', alignItems: 'center', gap: 10 }}><View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="house" color={c.primary} size={30} /></View><Text style={{ color: c.primary, fontWeight: '600', fontSize: 14 }}>Añade una foto de la vivienda</Text></View>}
      {home.photos[0] ? <BlurView blurTarget={imageTarget} intensity={24} blurMethod="dimezisBlurViewSdk31Plus" tint={c.text === '#F2F0F8' ? 'dark' : 'light'} style={{ position: 'absolute', top: 12, left: 12, overflow: 'hidden', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', paddingHorizontal: 12, paddingVertical: 8 }}><Text style={{ color: c.text === '#F2F0F8' ? '#FFFFFF' : '#251E33', fontWeight: '700', fontSize: 12 }}>Vivienda</Text></BlurView> : null}
      <View style={{ padding: 20, gap: 8 }}><Text style={{ color: c.text, fontSize: 22, fontWeight: '700' }}>{home.name || 'Mi vivienda'}</Text><Text style={{ color: c.muted, fontSize: 14 }}>{home.address || 'Añade la dirección de tu vivienda'}</Text></View>
    </Surface>

    <View style={{ gap: 13 }}>
      <SectionTitle title="Datos de la vivienda" action="Editar" actionTone="edit" onAction={() => setEdit(true)} />
      <Surface style={{ paddingHorizontal: 17, paddingVertical: 5 }}>
        <InfoRow icon="rent" title="Alquiler" detail={home.rent ? `${money(home.rent)} al mes` : 'Añade el coste mensual'} />
        <InfoRow icon="calendar" title="Fecha de entrada" detail={home.moveIn ? new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(new Date(home.moveIn + 'T12:00:00')) : 'Aún sin indicar'} />
        <InfoRow icon="receipt" title="Notas" detail={home.notes || 'Guarda aquí detalles importantes'} last />
      </Surface>
    </View>

    <View style={{ gap: 13 }}>
      <SectionTitle title="Fotos de casa" action="Añadir" actionTone="add" onAction={() => void pickImage()} />
      {home.photos.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{home.photos.map((photo) => <View key={photo.id} style={{ width: '47%', flexGrow: 1, maxWidth: '49%', borderRadius: 18, overflow: 'hidden', backgroundColor: c.surface }}><Image source={{ uri: photo.uri }} style={{ width: '100%', height: 136, backgroundColor: c.surfaceAlt }} resizeMode="cover" /><Pressable accessibilityRole="button" accessibilityLabel={`Eliminar foto ${photo.caption}`} onPress={() => confirmRemove(photo.id)} hitSlop={6} style={{ position: 'absolute', top: 8, right: 8, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: c.surface }}><Icon name="trash" color={c.text} size={18} /></Pressable><Text numberOfLines={1} style={{ color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontWeight: '600' }}>{photo.caption}</Text></View>)}</View> : <Surface><EmptyState icon="image" title="Tu galería está vacía" detail="Añade fotos del estado de la casa, habitaciones o arreglos pendientes." /></Surface>}
    </View>
    <Button title="Añadir una foto" icon="camera" kind="add" onPress={() => void pickImage()} />
    <Button title="Eliminar datos de la vivienda" icon="trash" kind="destructive" loading={deleting} onPress={confirmDeleteHome} />
    <HomeEditSheet key={`${home.name}-${home.address}-${home.rent}`} visible={edit} home={home} onClose={() => setEdit(false)} />
    </>}
    <InventoryItemSheet key={editingInventory?.id ?? 'new-inventory-item'} visible={inventorySheet} initial={editingInventory ?? undefined} onClose={() => { setInventorySheet(false); setEditingInventory(null); }} onSave={saveInventory} />
  </Screen>;
}

function InventorySection({ inventory, shoppingItems, onAdd, onEdit, onDelete, onAddToShopping }: { inventory: InventoryItem[]; shoppingItems: { inventoryId?: string; checked: boolean }[]; onAdd: () => void; onEdit: (item: InventoryItem) => void; onDelete: (item: InventoryItem) => void; onAddToShopping: (item: InventoryItem) => void }) {
  const c = useTheme(useOwnly().themeMode);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'low'>('all');
  const visible = inventory.filter((item) => (filter === 'all' || item.quantity <= item.minQuantity) && [item.name, item.location, item.category].join(' ').toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')));
  const lowStock = inventory.filter((item) => item.quantity <= item.minQuantity).length;
  return <>
    <Surface style={{ gap: 7, backgroundColor: lowStock ? c.orangeSoft : c.greenSoft }}>
      <Text style={{ color: lowStock ? c.orange : c.green, fontSize: 13, fontWeight: '600' }}>{lowStock ? 'Hay cosas que reponer' : 'Todo bajo control'}</Text>
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{lowStock ? `${lowStock} ${lowStock === 1 ? 'producto necesita' : 'productos necesitan'} reposición` : 'Tu inventario está al día'}</Text>
      <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>Al bajar de la cantidad mínima puedes añadirlo a la compra. Cuando lo marques como comprado, actualizará las existencias.</Text>
    </Surface>
    <SectionTitle title="En casa" action="Añadir" actionTone="add" onAction={onAdd} />
    {inventory.length ? <View style={{ gap: 8 }}>
      <Field icon="search" accessibilityLabel="Buscar en el inventario" placeholder="Buscar producto o ubicación" value={query} onChangeText={setQuery} />
      <Segmented options={[{ label: 'Todos', value: 'all', icon: 'filter' }, { label: 'Para reponer', value: 'low', icon: 'warning' }]} value={filter} onChange={setFilter} />
    </View> : null}
    {visible.length ? <Surface style={{ paddingHorizontal: 14, paddingVertical: 5 }}>
      {visible.map((item, index) => {
        const low = item.quantity <= item.minQuantity;
        const alreadyListed = shoppingItems.some((listItem) => listItem.inventoryId === item.id && !listItem.checked);
        return <View key={item.id} style={{ minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: index === visible.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: low ? c.orangeSoft : c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="inventory" color={low ? c.orange : c.primary} size={20} /></View>
          <Pressable onPress={() => onEdit(item)} style={{ flex: 1, paddingVertical: 10, gap: 4 }}><Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{item.name}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{item.quantity} {item.unit} · {item.location} · mín. {item.minQuantity}</Text></Pressable>
          {low ? <Pressable disabled={alreadyListed} accessibilityRole="button" accessibilityLabel={`Añadir ${item.name} a la lista de la compra`} onPress={() => onAddToShopping(item)} style={{ paddingHorizontal: 10, minHeight: 40, justifyContent: 'center', borderRadius: 12, backgroundColor: alreadyListed ? c.surfaceAlt : c.greenSoft }}><Text style={{ color: alreadyListed ? c.muted : c.green, fontSize: 12, fontWeight: '700' }}>{alreadyListed ? 'En lista' : 'Comprar'}</Text></Pressable> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${item.name}`} onPress={() => onDelete(item)} hitSlop={8} style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" color={c.red} size={18} /></Pressable>
        </View>;
      })}
    </Surface> : <Surface><EmptyState icon="inventory" title={inventory.length ? "Sin resultados" : "Tu inventario empieza aquí"} detail={inventory.length ? "Cambia la búsqueda o el filtro." : "Añade lo que tienes en despensa, nevera o congelador."} /></Surface>}
    <Button title="Añadir al inventario" icon="plus" kind="add" onPress={onAdd} />
  </>;
}

const money = (value: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);

function InfoRow({ icon, title, detail, last = false }: { icon: 'rent' | 'calendar' | 'receipt'; title: string; detail: string; last?: boolean }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={c.primary} /></View><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{title}</Text><Text style={{ color: c.muted, fontSize: 13 }}>{detail}</Text></View></View>;
}

function InventoryItemSheet({ visible, initial, onClose, onSave }: { visible: boolean; initial?: InventoryItem; onClose: () => void; onSave: (entry: Omit<InventoryItem, 'id'>) => Promise<void> }) {
  const c = modalTheme(useTheme(useOwnly().themeMode));
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'Comida');
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 0));
  const [unit, setUnit] = useState(initial?.unit ?? 'unidad');
  const [minQuantity, setMinQuantity] = useState(String(initial?.minQuantity ?? 1));
  const [location, setLocation] = useState<InventoryItem['location']>(initial?.location ?? 'Despensa');
  const [saving, setSaving] = useState(false);
  return <Sheet visible={visible} onClose={onClose} title={initial ? 'Editar producto' : 'Añadir al inventario'}>
    <View style={{ gap: 14 }}>
      <Field label="Producto *" value={name} onChangeText={setName} placeholder="Ej. Arroz" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Cantidad actual" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="0" /></View>
        <View style={{ flex: 1 }}><Field label="Unidad" value={unit} onChangeText={setUnit} placeholder="unidad, kg…" /></View>
      </View>
      <Field label="Avisarme al llegar a" value={minQuantity} onChangeText={setMinQuantity} keyboardType="decimal-pad" placeholder="1" />
      <Field label="Categoría" value={category} onChangeText={setCategory} placeholder="Comida, higiene, limpieza…" />
      <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>Dónde lo guardas</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(['Despensa', 'Nevera', 'Congelador', 'Baño', 'Limpieza', 'Otro'] as const).map((option) => <Pressable key={option} onPress={() => setLocation(option)} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 13, backgroundColor: location === option ? c.primarySoft : c.surfaceAlt }}><Text style={{ color: location === option ? c.primary : c.inputText, fontSize: 13, fontWeight: '600' }}>{option}</Text></Pressable>)}</View>
      <Button title={initial ? 'Guardar producto' : 'Añadir producto'} kind={initial ? 'primary' : 'add'} icon={initial ? 'save' : 'plus'} loading={saving} disabled={!name.trim()} onPress={async () => { setSaving(true); try { await onSave({ name: name.trim(), category: category.trim() || 'Otros', quantity: Math.max(0, Number(quantity.replace(',', '.')) || 0), unit: unit.trim() || 'unidad', minQuantity: Math.max(0, Number(minQuantity.replace(',', '.')) || 0), location }); } finally { setSaving(false); } }} />
    </View>
  </Sheet>;
}

function HomeEditSheet({ visible, home, onClose }: { visible: boolean; home: Home; onClose: () => void }) {
  const { updateHome } = useOwnly();
  const [name, setName] = useState(home.name);
  const [address, setAddress] = useState(home.address === 'Añade aquí tu dirección' ? '' : home.address);
  const [rent, setRent] = useState(home.rent ? String(home.rent) : '');
  const [moveIn, setMoveIn] = useState(home.moveIn);
  const [notes, setNotes] = useState(home.notes);
  const [saving, setSaving] = useState(false);
  async function save() {
  const showDialog = useDialog();
    setSaving(true);
    try { await updateHome({ name: name.trim() || 'Mi vivienda', address: address.trim(), rent: Number(rent.replace(',', '.')) || 0, moveIn, notes: notes.trim() }); onClose(); }
    catch (error) { showDialog('No se han guardado los cambios', error instanceof Error ? error.message : 'Comprueba la conexión y vuelve a intentarlo.'); }
    finally { setSaving(false); }
  }
  return <Sheet visible={visible} onClose={onClose} title="Datos de mi casa">
    <View style={{ gap: 13 }}>
      <Field label="Nombre" value={name} onChangeText={setName} placeholder="Mi vivienda" />
      <Field label="Dirección" value={address} onChangeText={setAddress} placeholder="Calle, número, ciudad" />
      <Field label="Alquiler mensual (€)" value={rent} onChangeText={setRent} placeholder="720" keyboardType="decimal-pad" />
      <DateField label="Fecha de entrada" value={moveIn} onChange={setMoveIn} optional />
      <Field label="Notas" value={notes} onChangeText={setNotes} placeholder="Detalles que quieras recordar" multiline textAlignVertical="top" style={{ minHeight: 82 }} />
      <Button title="Guardar cambios" icon="save" loading={saving} onPress={() => void save()} />
    </View>
  </Sheet>;
}
