import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { AppSectionHeader, Button, EmptyState, Field, MotionRow, Screen, SectionTitle, Sheet, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';
import type { Recipe } from '@/types';

export default function MealsScreen() {
  const { data, addRecipe, updateRecipe, removeRecipe, toggleRecipeFavorite } = useOwnly();
  const c = useTheme(useOwnly().themeMode);
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  async function save(recipe: Omit<Recipe, 'id' | 'favorite'>): Promise<boolean> {
    try {
      if (editing) await updateRecipe(editing.id, recipe);
      else await addRecipe(recipe);
      setSheet(false);
      setEditing(null);
      return true;
    }
    catch (error) { Alert.alert('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión.'); return false; }
  }

  function confirmRemove(recipe: Recipe) {
    Alert.alert('Eliminar receta', `«${recipe.title}» se eliminará definitivamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        void removeRecipe(recipe.id).catch((error) => Alert.alert('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.'));
      } },
    ]);
  }
  async function favorite(recipe: Recipe) {
    try { await toggleRecipeFavorite(recipe.id, !recipe.favorite); }
    catch (error) { Alert.alert('No se ha actualizado', error instanceof Error ? error.message : 'Comprueba tu conexión.'); }
  }

  return <Screen header={<AppSectionHeader title="Comidas" icon="food" subtitle="Tus recetas, a tu manera." onAdd={() => { setEditing(null); setSheet(true); }} />}>
    <Surface style={{ backgroundColor: c.primarySoft, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="food" color={c.primary} size={23} /></View>
      <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Cocina sin complicarte</Text><Text style={{ color: c.muted, fontSize: 13 }}>Apunta lo que te gusta y repítelo.</Text></View>
    </Surface>
    <View style={{ gap: 13 }}>
      <SectionTitle title="Mis recetas" />
      {data.recipes.length ? data.recipes.map((recipe) => <MotionRow key={recipe.id}><RecipeCard recipe={recipe} onFavorite={() => void favorite(recipe)} onEdit={() => { setEditing(recipe); setSheet(true); }} onRemove={() => confirmRemove(recipe)} /></MotionRow>) : <Surface><EmptyState icon="food" title="Todavía no hay recetas" detail="Guarda recetas escritas o añade el enlace a un vídeo." /></Surface>}
    </View>
    <RecipeSheet key={editing?.id ?? 'new-recipe'} visible={sheet} initial={editing ?? undefined} onClose={() => { setSheet(false); setEditing(null); }} onSave={save} />
  </Screen>;
}

function RecipeCard({ recipe, onFavorite, onEdit, onRemove }: { recipe: Recipe; onFavorite: () => void; onEdit: () => void; onRemove: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  const hasVideo = Boolean(recipe.videoUrl);
  return <Surface style={{ padding: 18, gap: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <View style={{ flex: 1, gap: 7 }}><Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{recipe.title}</Text><Text style={{ color: c.muted, lineHeight: 20, fontSize: 14 }}>{recipe.description}</Text></View>
      <Pressable onPress={onFavorite} accessibilityRole="button" accessibilityLabel={recipe.favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: recipe.favorite ? c.redSoft : c.surfaceAlt }}><Icon name={recipe.favorite ? 'heartFilled' : 'heart'} color={recipe.favorite ? c.red : c.muted} size={20} /></Pressable>
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Editar ${recipe.title}`} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: c.primarySoft }}><Icon name="edit" color={c.primary} size={18} /></Pressable>
      <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Eliminar ${recipe.title}`} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: c.redSoft }}><Icon name="trash" color={c.red} size={18} /></Pressable>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="clock" color={c.muted} size={16} /><Text style={{ color: c.muted, fontSize: 13 }}>{recipe.minutes ? `${recipe.minutes} min` : 'Sin tiempo'}</Text></View>
      {hasVideo ? <Pressable onPress={() => Linking.openURL(recipe.videoUrl!).catch(() => Alert.alert('No se ha podido abrir el vídeo', 'Comprueba que el enlace sea correcto.'))} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, backgroundColor: c.primarySoft, borderRadius: 12 }}><Icon name="play" color={c.primary} size={18} /><Text style={{ color: c.primary, fontSize: 13, fontWeight: '600' }}>Ver vídeo</Text></Pressable> : null}
    </View>
  </Surface>;
}

function RecipeSheet({ visible, initial, onClose, onSave }: { visible: boolean; initial?: Recipe; onClose: () => void; onSave: (recipe: Omit<Recipe, 'id' | 'favorite'>) => Promise<boolean> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [minutes, setMinutes] = useState(initial?.minutes ? String(initial.minutes) : '');
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '');
  const [saving, setSaving] = useState(false);
  return <Sheet visible={visible} onClose={onClose} title={initial ? 'Editar receta' : 'Nueva receta'}>
    <View style={{ gap: 14 }}>
      <Field label="Nombre" value={title} onChangeText={setTitle} placeholder="Ej. Tortilla de patata" returnKeyType="next" />
      <Field label="Ingredientes o pasos" value={description} onChangeText={setDescription} placeholder="Escribe una nota breve" multiline textAlignVertical="top" style={{ minHeight: 94 }} />
      <Field label="Tiempo aproximado (min)" value={minutes} onChangeText={setMinutes} placeholder="20" keyboardType="number-pad" />
      <Field label="Enlace a vídeo" value={videoUrl} onChangeText={setVideoUrl} placeholder="https://… (opcional)" keyboardType="url" autoCapitalize="none" />
      <Button title={initial ? 'Guardar cambios' : 'Guardar receta'} icon="check" loading={saving} disabled={!title.trim()} onPress={async () => {
        const url = videoUrl.trim();
        if (url && !/^https?:\/\//i.test(url)) { Alert.alert('Revisa el enlace', 'Incluye http:// o https:// al principio.'); return; }
        setSaving(true);
        const saved = await onSave({ title: title.trim(), description: description.trim(), minutes: Number(minutes) || 0, videoUrl: url || undefined });
        setSaving(false);
        if (saved) { setTitle(''); setDescription(''); setMinutes(''); setVideoUrl(''); }
      }} />
    </View>
  </Sheet>;
}
