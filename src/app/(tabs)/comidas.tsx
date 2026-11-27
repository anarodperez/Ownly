import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { AppSectionHeader, Button, EmptyState, Field, MotionRow, Screen, SectionTitle, Sheet, SheetAccordion, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { modalTheme, useTheme } from '@/theme';
import type { Recipe, RecipeIngredient } from '@/types';

const foodCategories = ['Pasta', 'Legumbres', 'Pescado', 'Verduras', 'Vegetales', 'Carne', 'Fritura', 'Arroz', 'Ensaladas', 'Sopas', 'Postres', 'Otros'];
const mealTypes = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const ingredientUnits = ['g', 'kg', 'ml', 'l', 'ud.', 'cda.', 'cdta.', 'pizca', 'paq.', 'al gusto'];
type RecipeDraft = Omit<Recipe, 'id' | 'favorite'>;

export default function MealsScreen() {
  const { data, addRecipe, updateRecipe, removeRecipe, toggleRecipeFavorite, themeMode } = useOwnly();
  const c = useTheme(themeMode);
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [viewing, setViewing] = useState<Recipe | null>(null);

  async function save(recipe: RecipeDraft): Promise<boolean> {
    try {
      if (editing) await updateRecipe(editing.id, recipe);
      else await addRecipe(recipe);
      setSheet(false);
      setEditing(null);
      return true;
    } catch (error) {
      Alert.alert('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión.');
      return false;
    }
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

  return <Screen header={<AppSectionHeader title="Comidas" icon="food" subtitle="Recetas completas, listas para cocinar." onAdd={() => { setEditing(null); setSheet(true); }} />}>
    <Surface style={{ backgroundColor: c.primarySoft, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="food" color={c.primary} size={23} /></View>
      <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Todo lo que necesitas para cocinar</Text><Text style={{ color: c.muted, fontSize: 13 }}>Ingredientes, cantidades y pasos en un mismo sitio.</Text></View>
    </Surface>
    <View style={{ gap: 13 }}>
      <SectionTitle title="Mis recetas" />
      {data.recipes.length ? data.recipes.map((recipe) => <MotionRow key={recipe.id}><RecipeCard recipe={recipe} onOpen={() => setViewing(recipe)} onFavorite={() => void favorite(recipe)} onEdit={() => { setEditing(recipe); setSheet(true); }} onRemove={() => confirmRemove(recipe)} /></MotionRow>) : <Surface><EmptyState icon="food" title="Todavía no hay recetas" detail="Guarda ingredientes, pasos y enlaces de vídeo para tenerlos a mano al cocinar." /></Surface>}
    </View>
    <RecipeSheet key={editing?.id ?? 'new-recipe'} visible={sheet} initial={editing ?? undefined} onClose={() => { setSheet(false); setEditing(null); }} onSave={save} />
    <RecipeDetailSheet recipe={viewing} onClose={() => setViewing(null)} />
  </Screen>;
}

function RecipeCard({ recipe, onOpen, onFavorite, onEdit, onRemove }: { recipe: Recipe; onOpen: () => void; onFavorite: () => void; onEdit: () => void; onRemove: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  const tags = [...recipe.foodCategories, ...recipe.mealTypes];
  return <Surface style={{ padding: 18, gap: 13 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9 }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Ver receta ${recipe.title}`} style={{ flex: 1, gap: 7, minHeight: 48, justifyContent: 'center' }}>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{recipe.title}</Text>
        <Text numberOfLines={2} style={{ color: c.muted, lineHeight: 20, fontSize: 14 }}>{recipe.description || `${recipe.ingredients.length} ingredientes · ${recipe.steps.length} pasos`}</Text>
      </Pressable>
      <Pressable onPress={onFavorite} accessibilityRole="button" accessibilityLabel={recipe.favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: recipe.favorite ? c.redSoft : c.surfaceAlt }}><Icon name={recipe.favorite ? 'heartFilled' : 'heart'} color={recipe.favorite ? c.red : c.muted} size={20} /></Pressable>
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Editar ${recipe.title}`} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: c.primarySoft }}><Icon name="edit" color={c.primary} size={18} /></Pressable>
      <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Eliminar ${recipe.title}`} hitSlop={7} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 13, backgroundColor: c.redSoft }}><Icon name="trash" color={c.red} size={18} /></Pressable>
    </View>
    {tags.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{tags.slice(0, 5).map((tag) => <Tag key={tag} label={tag} selected />)}</View> : null}
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        {recipe.minutes ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="clock" color={c.muted} size={16} /><Text style={{ color: c.muted, fontSize: 13 }}>{recipe.minutes} min</Text></View> : null}
        {recipe.servings ? <Text style={{ color: c.muted, fontSize: 13 }}>{recipe.servings} raciones</Text> : null}
      </View>
      <Pressable onPress={onOpen} accessibilityRole="button" style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, backgroundColor: c.primarySoft, borderRadius: 12 }}><Icon name={recipe.videoUrl ? 'play' : 'arrow'} color={c.primary} size={17} /><Text style={{ color: c.primary, fontSize: 13, fontWeight: '600' }}>{recipe.videoUrl ? 'Ver receta y vídeo' : 'Ver receta'}</Text></Pressable>
    </View>
  </Surface>;
}

function RecipeSheet({ visible, initial, onClose, onSave }: { visible: boolean; initial?: Recipe; onClose: () => void; onSave: (recipe: RecipeDraft) => Promise<boolean> }) {
  const c = modalTheme(useTheme(useOwnly().themeMode));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [minutes, setMinutes] = useState(initial?.minutes != null ? String(initial.minutes) : '');
  const [servings, setServings] = useState(initial?.servings != null ? String(initial.servings) : '');
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '');
  const [selectedFood, setSelectedFood] = useState<string[]>(initial?.foodCategories ?? []);
  const [selectedMeals, setSelectedMeals] = useState<string[]>(initial?.mealTypes ?? []);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(initial?.ingredients ?? []);
  const [steps, setSteps] = useState<string[]>(initial?.steps ?? []);
  const [stepHeights, setStepHeights] = useState<number[]>(initial?.steps.map(() => 54) ?? []);
  const [saving, setSaving] = useState(false);

  function toggle(list: string[], setList: (next: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }
  function updateIngredient(index: number, patch: Partial<RecipeIngredient>) {
    setIngredients((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }
  function updateStep(index: number, value: string) {
    setSteps((current) => current.map((item, i) => i === index ? value : item));
  }
  const basicSummary = [minutes ? `${minutes} min` : '', servings ? `${servings} raciones` : ''].filter(Boolean).join(' · ') || 'Añade tiempo y raciones si los necesitas';

  return <Sheet visible={visible} onClose={onClose} title={initial ? 'Editar receta' : 'Nueva receta'}>
    <View style={{ gap: 20 }}>
      <SheetAccordion icon="food" title="Datos básicos" detail={basicSummary} defaultExpanded>
        <Field label="Nombre de la receta *" value={title} onChangeText={setTitle} placeholder="Ej. Pollo al horno con verduras" returnKeyType="next" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Tiempo en min" value={minutes} onChangeText={setMinutes} placeholder="35" keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Raciones" value={servings} onChangeText={setServings} placeholder="2" keyboardType="number-pad" /></View>
        </View>
      </SheetAccordion>

      <SheetAccordion icon="basket" title="Tipo de comida" detail={selectedFood.length ? selectedFood.join(' · ') : 'Elige una o varias categorías'}>
        <TagPicker values={foodCategories} selected={selectedFood} onToggle={(value) => toggle(selectedFood, setSelectedFood, value)} />
      </SheetAccordion>

      <SheetAccordion icon="sun" title="Momento del día" detail={selectedMeals.length ? selectedMeals.join(' · ') : 'Desayuno, almuerzo, merienda o cena'}>
        <TagPicker values={mealTypes} selected={selectedMeals} onToggle={(value) => toggle(selectedMeals, setSelectedMeals, value)} />
      </SheetAccordion>

      <SheetAccordion icon="inventory" title="Ingredientes" detail={`${ingredients.length} ${ingredients.length === 1 ? 'ingrediente' : 'ingredientes'} · cantidad y unidad`} defaultExpanded>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ flex: 1, color: c.muted, fontSize: 13, lineHeight: 18 }}>Añade pollo, pimiento, agua, sal y sus cantidades.</Text>
          <Pressable accessibilityRole="button" onPress={() => setIngredients((current) => [...current, { name: '', quantity: '', unit: '' }])} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: c.primarySoft }}><Icon name="plus" color={c.primary} size={16} /><Text style={{ color: c.primary, fontWeight: '700', fontSize: 13 }}>Añadir</Text></Pressable>
        </View>
        {ingredients.length ? ingredients.map((ingredient, index) => <IngredientEditorRow key={`ingredient-${index}`} ingredient={ingredient} index={index} onChange={(patch) => updateIngredient(index, patch)} onRemove={() => setIngredients((current) => current.filter((_, i) => i !== index))} />) : <Text style={{ color: c.muted, fontSize: 13 }}>Añade ingredientes como pollo, pimiento, agua o sal.</Text>}
      </SheetAccordion>

      <SheetAccordion icon="tasks" title="Preparación" detail={`${steps.length} ${steps.length === 1 ? 'paso' : 'pasos'} · instrucciones en orden`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ flex: 1, color: c.muted, fontSize: 13, lineHeight: 18 }}>Describe qué hacer paso a paso.</Text>
          <Pressable accessibilityRole="button" onPress={() => { setSteps((current) => [...current, '']); setStepHeights((current) => [...current, 54]); }} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: c.primarySoft }}><Icon name="plus" color={c.primary} size={16} /><Text style={{ color: c.primary, fontWeight: '700', fontSize: 13 }}>Añadir</Text></Pressable>
        </View>
        {steps.length ? steps.map((step, index) => <View key={`step-${index}`} style={{ padding: 12, gap: 9, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ marginTop: 29, width: 28, height: 28, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 12, fontWeight: '700', color: c.primary }}>{index + 1}</Text></View>
            <Field containerStyle={{ flex: 1, minWidth: 0 }} label={`Paso ${index + 1} *`} accessibilityLabel={`Paso ${index + 1}`} value={step} onChangeText={(value) => updateStep(index, value)} onContentSizeChange={(event) => {
              const height = Math.min(168, Math.max(54, Math.ceil(event.nativeEvent.contentSize.height + 24)));
              setStepHeights((current) => current.map((currentHeight, i) => i === index ? height : currentHeight));
            }} placeholder="Describe qué hay que hacer..." multiline scrollEnabled={(stepHeights[index] ?? 54) >= 168} textAlignVertical="top" style={{ width: '100%', height: stepHeights[index] ?? 54, minHeight: 54, paddingVertical: 12, lineHeight: 21, backgroundColor: c.surfaceAlt }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 5 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Subir paso" disabled={index === 0} onPress={() => { setSteps((current) => moveItem(current, index, index - 1)); setStepHeights((current) => moveItem(current, index, index - 1)); }} style={{ width: 36, height: 34, borderRadius: 11, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: index === 0 ? 0.4 : 1 }}><Icon name="arrowUp" color={c.primary} size={16} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Bajar paso" disabled={index === steps.length - 1} onPress={() => { setSteps((current) => moveItem(current, index, index + 1)); setStepHeights((current) => moveItem(current, index, index + 1)); }} style={{ width: 36, height: 34, borderRadius: 11, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: index === steps.length - 1 ? 0.4 : 1 }}><Icon name="arrowDown" color={c.primary} size={16} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Eliminar paso" onPress={() => { setSteps((current) => current.filter((_, i) => i !== index)); setStepHeights((current) => current.filter((_, i) => i !== index)); }} style={{ width: 36, height: 34, borderRadius: 11, backgroundColor: c.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={c.red} size={16} /></Pressable>
          </View>
        </View>) : <Text style={{ color: c.muted, fontSize: 13 }}>Añade los pasos para seguir la receta mientras cocinas.</Text>}
      </SheetAccordion>

      <SheetAccordion icon="receipt" title="Notas" detail={description ? 'Nota guardada' : 'Trucos, sustituciones y consejos'}>
        <Field label="Notas de la receta" value={description} onChangeText={setDescription} placeholder="Escribe aquí tus notas..." multiline textAlignVertical="top" style={{ minHeight: 76 }} />
      </SheetAccordion>
      <SheetAccordion icon="link" title="Vídeo" detail={videoUrl ? 'Enlace añadido · se verá en la receta' : 'Añade un vídeo de YouTube o TikTok'}>
        <Field label="Enlace de YouTube o TikTok" value={videoUrl} onChangeText={setVideoUrl} placeholder="https://youtu.be/..." keyboardType="url" autoCapitalize="none" autoCorrect={false} />
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>El vídeo se reproducirá dentro de la ficha de la receta.</Text>
      </SheetAccordion>
      <Button title={initial ? 'Guardar cambios' : 'Guardar receta'} icon="check" loading={saving} disabled={!title.trim()} onPress={async () => {
        const url = videoUrl.trim();
        if (url && !isRecipeVideoUrl(url)) { Alert.alert('Enlace no compatible', 'Añade un enlace de YouTube o TikTok que empiece por https://.'); return; }
        if (ingredients.some((item) => !item.name.trim())) { Alert.alert('Falta un ingrediente', 'Completa el nombre de cada ingrediente o elimina las filas vacías.'); return; }
        if (steps.some((step) => !step.trim())) { Alert.alert('Falta un paso', 'Completa cada paso de preparación o elimina los pasos vacíos.'); return; }
        setSaving(true);
        const saved = await onSave({
          title: title.trim(), description: description.trim(),
          minutes: minutes.trim() ? Math.max(0, Number(minutes) || 0) : undefined,
          servings: servings.trim() ? Math.max(1, Number(servings) || 1) : undefined,
          foodCategories: selectedFood, mealTypes: selectedMeals,
          ingredients: ingredients.filter((item) => item.name.trim()).map((item) => ({ ...item, name: item.name.trim(), quantity: item.quantity.trim(), unit: item.unit.trim() })),
          steps: steps.map((step) => step.trim()).filter(Boolean), videoUrl: url || undefined,
        });
        setSaving(false);
        if (saved) {
          setTitle(''); setDescription(''); setMinutes(''); setServings(''); setVideoUrl('');
          setSelectedFood([]); setSelectedMeals([]); setIngredients([]); setSteps([]); setStepHeights([]);
        }
      }} />
    </View>
  </Sheet>;
}

function IngredientEditorRow({ ingredient, index, onChange, onRemove }: { ingredient: RecipeIngredient; index: number; onChange: (patch: Partial<RecipeIngredient>) => void; onRemove: () => void }) {
  const { themeMode } = useOwnly();
  const c = modalTheme(useTheme(themeMode));
  const [unitsOpen, setUnitsOpen] = useState(false);
  const unitOptions = ingredient.unit && !ingredientUnits.includes(ingredient.unit) ? [ingredient.unit, ...ingredientUnits] : ingredientUnits;
  return <View style={{ padding: 13, gap: 11, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 12, fontWeight: '700', color: c.primary }}>{index + 1}</Text></View>
      <Text style={{ flex: 1, color: c.text, fontSize: 14, fontWeight: '700' }}>Ingrediente {index + 1}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ingrediente ${index + 1}`} onPress={onRemove} hitSlop={6} style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" color={c.red} size={16} /></Pressable>
    </View>
    <Field label="Ingrediente *" accessibilityLabel={`Ingrediente ${index + 1}`} value={ingredient.name} onChangeText={(name) => onChange({ name })} placeholder="Pollo, sal..." />
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ flex: 0.85 }}><Field label="Cantidad" value={ingredient.quantity} onChangeText={(quantity) => onChange({ quantity })} placeholder="250" keyboardType="decimal-pad" /></View>
      <View style={{ flex: 1.15, gap: 8 }}>
        <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>Unidad</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Unidad del ingrediente ${index + 1}`} accessibilityState={{ expanded: unitsOpen }} onPress={() => setUnitsOpen((open) => !open)} style={({ pressed }) => [{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 13, borderRadius: 14, backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: unitsOpen ? c.primary : c.line, opacity: pressed ? 0.88 : 1 }]}>
          <Text style={{ color: ingredient.unit ? c.inputText : c.inputMuted, fontSize: 15, fontWeight: ingredient.unit ? '600' : '400' }}>{ingredient.unit || 'Elegir unidad'}</Text>
          <Icon name={unitsOpen ? 'chevronDown' : 'chevronRight'} color={c.muted} size={17} />
        </Pressable>
        {unitsOpen ? <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, padding: 9, borderRadius: 14, backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.line }}>
          {[...unitOptions, ...(ingredient.unit ? ['—'] : [])].map((unit) => {
            const value = unit === '—' ? '' : unit;
            const selected = ingredient.unit === value;
            return <Pressable key={unit} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => { onChange({ unit: value }); setUnitsOpen(false); }} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 11, borderRadius: 11, backgroundColor: selected ? c.primarySoft : c.surface, borderWidth: 1, borderColor: selected ? c.primary : c.line }}>
              <Text style={{ color: selected ? c.primary : c.text, fontSize: 13, fontWeight: selected ? '700' : '500' }}>{unit}</Text>
            </Pressable>;
          })}
        </View> : null}
      </View>
    </View>
  </View>;
}

function RecipeDetailSheet({ recipe, onClose }: { recipe: Recipe | null; onClose: () => void }) {
  const c = modalTheme(useTheme(useOwnly().themeMode));
  if (!recipe) return null;
  const embedUrl = recipe.videoUrl ? getEmbedUrl(recipe.videoUrl) : undefined;
  return <Sheet visible onClose={onClose} title={recipe.title}>
    <View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {recipe.minutes ? <MetaPill icon="clock" label={`${recipe.minutes} min`} /> : null}
        {recipe.servings ? <MetaPill icon="food" label={`${recipe.servings} raciones`} /> : null}
      </View>
      {recipe.foodCategories.length || recipe.mealTypes.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{[...recipe.foodCategories, ...recipe.mealTypes].map((tag) => <Tag key={tag} label={tag} selected />)}</View> : null}
      {embedUrl ? <SheetAccordion icon="play" title="Vídeo de la receta" detail="Reproducido dentro de Ownly" defaultExpanded>
        <View style={{ overflow: 'hidden', borderRadius: 14, backgroundColor: '#000000', aspectRatio: 16 / 9 }}><WebView source={{ uri: embedUrl }} style={{ flex: 1, backgroundColor: '#000000' }} originWhitelist={['https://*']} javaScriptEnabled domStorageEnabled allowsFullscreenVideo mediaPlaybackRequiresUserAction mixedContentMode="never" /></View>
      </SheetAccordion> : null}
      {recipe.ingredients.length ? <SheetAccordion icon="inventory" title="Ingredientes" detail={`${recipe.ingredients.length} en total${recipe.servings ? ` · ${recipe.servings} raciones` : ''}`} defaultExpanded>
        <View style={{ backgroundColor: c.surfaceAlt, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 4 }}>
          {recipe.ingredients.map((ingredient, index) => <View key={`${ingredient.name}-${index}`} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: index === recipe.ingredients.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.primary }} />
            <Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{ingredient.name}</Text>
            <Text style={{ color: c.muted, fontSize: 14, fontWeight: '600' }}>{[ingredient.quantity, ingredient.unit].filter(Boolean).join(' ')}</Text>
          </View>)}
        </View>
      </SheetAccordion> : null}
      {recipe.steps.length ? <SheetAccordion icon="tasks" title="Preparación" detail={`${recipe.steps.length} pasos · sigue el orden indicado`} defaultExpanded>
        {recipe.steps.map((step, index) => <View key={`detail-step-${index}`} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 11 }}>
          <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 13, fontWeight: '700' }}>{index + 1}</Text></View>
          <Text style={{ flex: 1, color: c.text, fontSize: 15, lineHeight: 22, paddingTop: 3 }}>{step}</Text>
        </View>)}
      </SheetAccordion> : null}
      {recipe.description ? <SheetAccordion icon="receipt" title="Notas" detail="Consejos y observaciones"><Text style={{ color: c.text, fontSize: 14, lineHeight: 21 }}>{recipe.description}</Text></SheetAccordion> : null}
      {!recipe.ingredients.length && !recipe.steps.length && !recipe.description && !embedUrl ? <EmptyState icon="food" title="Añade los detalles" detail="Edita la receta para guardar ingredientes, pasos y notas." /> : null}
    </View>
  </Sheet>;
}

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>{hint ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 16 }}>{hint}</Text> : null}</View>;
}

function TagPicker({ values, selected, onToggle }: { values: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{values.map((value) => <Tag key={value} label={value} selected={selected.includes(value)} onPress={() => onToggle(value)} />)}</View>;
}

function Tag({ label, selected, onPress }: { label: string; selected: boolean; onPress?: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  return <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'checkbox' : undefined} accessibilityState={onPress ? { checked: selected } : undefined} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, borderRadius: 12, backgroundColor: selected ? c.primarySoft : c.surfaceAlt, borderWidth: 1, borderColor: selected ? c.primary : c.line }}>
    {selected && onPress ? <Icon name="check" color={c.primary} size={13} /> : null}<Text style={{ color: selected ? c.primary : c.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
  </Pressable>;
}

function MetaPill({ icon, label }: { icon: 'clock' | 'food'; label: string }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: c.surfaceAlt }}><Icon name={icon} color={c.primary} size={15} /><Text style={{ color: c.text, fontSize: 13, fontWeight: '600' }}>{label}</Text></View>;
}

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function isRecipeVideoUrl(value: string) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return /(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)tiktok\.com$/.test(host);
  } catch { return false; }
}

function getEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host.endsWith('youtu.be')) {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?playsinline=1` : value;
    }
    if (host.endsWith('youtube.com')) {
      const id = url.searchParams.get('v') ?? url.pathname.match(/\/(?:shorts|embed|live)\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?playsinline=1` : value;
    }
    if (host.endsWith('tiktok.com')) {
      const id = url.pathname.match(/\/video\/(\d+)/)?.[1] ?? url.pathname.match(/\/player\/v1\/(\d+)/)?.[1];
      return id ? `https://www.tiktok.com/player/v1/${id}?controls=1&autoplay=0` : value;
    }
    return value;
  } catch { return value; }
}
