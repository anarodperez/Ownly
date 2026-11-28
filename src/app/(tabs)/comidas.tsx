import { useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Keyboard, Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier, FadeIn, FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/system-icon';
import { useDialog } from '@/components/dialogs';
import { AppSectionHeader, Button, EmptyState, Field, IconButton, MotionRow, Screen, SectionTitle, Segmented, Sheet, Surface } from '@/components/primitives';
import { foodCategories, mealTypes, normalize, RecipeCard, RecipeForm, TagPicker, type RecipeDraft } from '@/components/recipes';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';
import type { Recipe } from '@/types';

export default function MealsScreen() {
  const router = useRouter();
  const showDialog = useDialog();
  const { data, addRecipe, updateRecipe, removeRecipe } = useOwnly();
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mealFilter, setMealFilter] = useState<string[]>([]);
  const [foodFilter, setFoodFilter] = useState<string[]>([]);
  const [view, setView] = useState<'all' | 'categories'>('all');
  const [folder, setFolder] = useState<string | null>(null);
  const c = useTheme(useOwnly().themeMode);
  const moments = [...new Set([...mealTypes, ...data.recipes.flatMap((recipe) => recipe.mealTypes).filter(Boolean)])];
  const categories = [...new Set([...foodCategories, ...data.recipes.flatMap((recipe) => recipe.foodCategories).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'es'));
  const search = normalize(query.trim());
  const candidates = data.recipes.filter((recipe) =>
    !search || normalize([recipe.title, ...recipe.foodCategories, ...recipe.mealTypes, ...recipe.ingredients.map((ingredient) => ingredient.name)].join(' ')).includes(search)
  );
  const matching = (meal: string[], food: string[]) => candidates.filter((recipe) =>
    (!meal.length || meal.some((type) => recipe.mealTypes.includes(type))) && (!food.length || food.some((category) => recipe.foodCategories.includes(category)))
  );
  const filtered = matching(mealFilter, foodFilter);
  const folderRecipes = (recipes: Recipe[], name: string) =>
    recipes.filter((recipe) => name ? recipe.foodCategories.includes(name) : !recipe.foodCategories.some(Boolean));
  const recipes = view === 'categories' && folder !== null ? folderRecipes(filtered, folder) : filtered;
  const showingFolders = view === 'categories' && folder === null;
  const folders = [...categories, ''].map((name) => ({ name, total: folderRecipes(filtered, name).length })).filter(({ total }) => total > 0);
  const hasFilters = mealFilter.length > 0 || foodFilter.length > 0;

  function clearFilters() {
    setMealFilter([]);
    setFoodFilter([]);
  }

  function changeView(next: 'all' | 'categories') {
    setView(next);
    setFolder(null);
  }

  function openFilters() {
    Keyboard.dismiss();
    setFiltersOpen(true);
  }

  async function save(recipe: RecipeDraft): Promise<boolean> {
    try {
      if (editing) await updateRecipe(editing.id, recipe);
      else await addRecipe(recipe);
      setSheet(false);
      setEditing(null);
      return true;
    } catch (error) {
      showDialog('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión.');
      return false;
    }
  }

  function confirmRemove(recipe: Recipe) {
    showDialog('Eliminar receta', `«${recipe.title}» se eliminará definitivamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        void removeRecipe(recipe.id).catch((error) => showDialog('No se ha podido eliminar', error instanceof Error ? error.message : 'Inténtalo de nuevo.'));
      } },
    ]);
  }

  return <Screen resetOnTabChange header={<AppSectionHeader title="Comidas" icon="food" subtitle="Recetas completas, listas para cocinar." onAdd={() => { setEditing(null); setSheet(true); }} />}>
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Field containerStyle={{ flex: 1, minWidth: 0 }} accessory={<View pointerEvents="none" style={{ paddingRight: 14 }}><Icon name="search" color={c.muted} size={19} /></View>} accessibilityLabel="Buscar recetas" placeholder="Busca por receta o ingrediente" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
        <IconButton icon="filter" tone={hasFilters ? 'primary' : 'soft'} label={hasFilters ? 'Filtros activos' : 'Filtrar recetas'} onPress={openFilters} />
      </View>
      <Segmented options={[{ label: 'Todas', value: 'all' }, { label: 'Categorías', value: 'categories', icon: 'dashboard' }]} value={view} onChange={changeView} />
      {hasFilters ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, color: c.muted, fontSize: 13 }}>{[...mealFilter, ...foodFilter].join(' · ')}</Text>
        <Button title="Quitar filtros" kind="quiet" onPress={clearFilters} />
      </View> : null}
    </View>
    <Sheet compactClose visible={filtersOpen} title="Filtros de recetas" icon="filter" onClose={() => setFiltersOpen(false)}
      headerAction={hasFilters ? <IconButton compact icon="clearFilters" tone="soft" label="Limpiar filtros" onPress={clearFilters} /> : null}>
      {moments.length ? <FilterGroup title="Momento del día" icon="clock" options={moments} value={mealFilter}
        onChange={setMealFilter} /> : null}
      {categories.length ? <FilterGroup title="Tipo de comida" icon="category" options={categories} value={foodFilter}
        onChange={setFoodFilter} /> : null}
      {!moments.length && !categories.length ? <EmptyState icon="filter" title="Aún no hay categorías" detail="Añade un tipo de comida o un momento del día a una receta para filtrar por él." /> : null}
    </Sheet>
    {showingFolders ? <View style={{ gap: 10 }}>
      {folders.length ? <RecipeGrid items={folders} itemKey={({ name }) => name} renderItem={({ name, total }) => <Pressable accessibilityRole="button"
        accessibilityLabel={(name || 'Sin categoría') + ', ' + total + (total === 1 ? ' receta' : ' recetas')} onPress={() => setFolder(name)}
        style={({ pressed }) => ({ flex: 1, minHeight: 116, gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.surfaceAlt : c.surface })}>
        <View style={{ width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft }}>
          <Icon name="folder" color={c.primary} size={23} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{name || 'Sin categoría'}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{total} {total === 1 ? 'receta' : 'recetas'}</Text>
        </View>
      </Pressable>} /> : <Surface><EmptyState icon="folder" title="No hay categorías para mostrar" detail={data.recipes.length ? 'Cambia la búsqueda o quita los filtros.' : 'Añade una receta para empezar a organizar tu recetario.'} /></Surface>}
    </View> : <View style={{ gap: 13 }}>
      {view === 'categories' && folder !== null ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton icon="back" label="Volver a categorías" onPress={() => setFolder(null)} />
        <Text accessibilityRole="header" style={{ flex: 1, color: c.text, fontSize: 18, fontWeight: '700' }}>{folder || 'Sin categoría'}</Text>
      </View> : <SectionTitle title="Mis recetas" />}
      {recipes.length ? recipes.map((recipe) => <MotionRow key={recipe.id}><RecipeCard recipe={recipe} onOpen={() => router.push({ pathname: '/recetas/[id]', params: { id: recipe.id } })} onEdit={() => { setEditing(recipe); setSheet(true); }} onRemove={() => confirmRemove(recipe)} /></MotionRow>)
        : <Surface><EmptyState icon="food" title={data.recipes.length ? 'No hay recetas que coincidan' : 'Todavía no hay recetas'} detail={data.recipes.length ? 'Cambia la búsqueda o los filtros.' : 'Guarda ingredientes, pasos y vídeos para consultarlos al cocinar.'} /></Surface>}
    </View>}
    <Sheet visible={sheet} title={editing ? 'Editar receta' : 'Nueva receta'} icon="food" onClose={() => { setSheet(false); setEditing(null); }}>
      {sheet ? <RecipeForm key={editing?.id ?? 'new'} initial={editing ?? undefined} onSave={save} /> : null}
    </Sheet>
  </Screen>;
}


function RecipeGrid<T>({ items, itemKey, renderItem }: { items: T[]; itemKey: (item: T) => string; renderItem: (item: T) => ReactNode }) {
  return <View style={{ gap: 10 }}>
    {Array.from({ length: Math.ceil(items.length / 2) }, (_, row) => {
      const pair = items.slice(row * 2, row * 2 + 2);
      return <View key={itemKey(pair[0])} style={{ flexDirection: 'row', gap: 10 }}>
        {pair.map((item) => <View key={itemKey(item)} style={{ flex: 1, minWidth: 0 }}>{renderItem(item)}</View>)}
        {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
      </View>;
    })}
  </View>;
}

const selectionEase = cubicBezier(0.23, 1, 0.32, 1);
const selectionIn = FadeIn.duration(140).reduceMotion(ReduceMotion.System);
const selectionOut = FadeOut.duration(100).reduceMotion(ReduceMotion.System);

function FilterGroup({ title, icon, options, value, onChange }: { title: string; icon: IconName; options: string[]; value: string[]; onChange: (value: string[]) => void }) {
  const c = useTheme(useOwnly().themeMode);
  const reduced = useReducedMotion();
  return <Surface style={{ padding: 14, gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} color={c.primary} size={19} />
      <Text accessibilityRole="header" style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>{title}</Text>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((option) => {
        const selected = value.includes(option);
        return <Pressable key={option} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => onChange(selected ? value.filter((item) => item !== option) : [...value, option])}>
          {({ pressed }) => <Animated.View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: selected ? c.primary : c.line, backgroundColor: selected ? c.primarySoft : c.surfaceAlt, opacity: pressed ? 0.78 : 1, transitionProperty: ['backgroundColor', 'opacity'], transitionDuration: reduced ? 0 : 140, transitionTimingFunction: selectionEase }}>
            <Text style={{ color: selected ? c.primary : c.text, fontSize: 14, fontWeight: '600' }}>{option}</Text>
            <View style={{ width: 15 }}>{selected ? <Animated.View entering={selectionIn} exiting={selectionOut}><Icon name="check" color={c.primary} size={15} /></Animated.View> : null}</View>
          </Animated.View>}
        </Pressable>;
      })}
    </View>
  </Surface>;
}
