import { useDialog } from '@/components/dialogs';
import { DateField } from '@/components/date-field';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Button, EmptyState, Field, IconButton, SheetAccordion, Surface } from '@/components/primitives';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { modalTheme, useTheme } from '@/theme';
import type { IngredientCategory, Recipe, RecipeIngredient } from '@/types';

export const foodCategories = ['Pasta', 'Legumbres', 'Pescado', 'Verduras', 'Vegetales', 'Carne', 'Fritura', 'Arroz', 'Ensaladas', 'Sopas', 'Postres', 'Otros'];
export const mealTypes = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const ingredientUnits = ['g', 'kg', 'ml', 'l', 'ud.', 'cda.', 'cdta.', 'pizca', 'paq.', 'al gusto'];
export type RecipeDraft = Omit<Recipe, 'id' | 'favorite'>;

export function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

export function RecipeCard({ recipe, onOpen, onEdit, onRemove }: { recipe: Recipe; onOpen: () => void; onEdit: () => void; onRemove: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  const [infoOpen, setInfoOpen] = useState(false);
  const tags = [...new Set([...recipe.foodCategories, ...recipe.mealTypes])];
  return <Surface style={{ padding: 14, gap: 13 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={'Ver receta: ' + recipe.title}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 3, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="food" color={c.primary} size={22} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>{recipe.title}</Text>
          <Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{recipe.ingredients.length} ingredientes · {recipe.steps.length} pasos</Text>
        </View>
      </Pressable>
      {tags.length ? <Pressable accessibilityRole="button" accessibilityLabel="Etiquetas de la receta" accessibilityState={{ expanded: infoOpen }} onPress={() => setInfoOpen((open) => !open)}
        style={{ width: 44, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: infoOpen ? c.blueSoft : c.surface }}>
        <Icon name="info" color={c.blue} size={21} />
      </Pressable> : null}
    </View>
    {recipe.description ? <Text numberOfLines={2} style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{recipe.description}</Text> : null}
    {recipe.minutes || recipe.servings ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {recipe.minutes ? <MetaPill icon="clock" label={recipe.minutes + ' min'} /> : null}
      {recipe.servings ? <MetaPill icon="food" label={recipe.servings + ' raciones'} /> : null}
    </View> : null}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 8, borderTopWidth: 1, borderTopColor: c.line }}>
      <Pressable onPress={onOpen} accessibilityRole="button"
        style={({ pressed }) => ({ flex: 1, minHeight: 48, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, backgroundColor: pressed ? c.primarySoft : c.surface })}>
        <Icon name={recipe.videoUrl ? 'play' : 'arrow'} color={c.primary} size={18} />
        <Text style={{ flexShrink: 1, color: c.primary, fontSize: 14, fontWeight: '700' }}>{recipe.videoUrl ? 'Ver receta y vídeo' : 'Ver receta'}</Text>
      </Pressable>
      <IconButton compact icon="edit" label={'Editar ' + recipe.title} onPress={onEdit} />
      <IconButton compact icon="trash" label={'Eliminar ' + recipe.title} onPress={onRemove} />
    </View>
    {infoOpen && tags.length ? <View style={{ backgroundColor: c.blueSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
      <Text accessibilityLiveRegion="polite" style={{ color: c.text, fontSize: 13, lineHeight: 19 }}>{tags.join(' · ')}</Text>
    </View> : null}
  </Surface>;
}

export function RecipeForm({ initial, onSave }: { initial?: Recipe; onSave: (recipe: RecipeDraft) => Promise<boolean> }) {
  const showDialog = useDialog();
  const c = modalTheme(useTheme(useOwnly().themeMode));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [minutes, setMinutes] = useState(initial?.minutes != null ? String(initial.minutes) : '');
  const [servings, setServings] = useState(initial?.servings != null ? String(initial.servings) : '');
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '');
  const { data } = useOwnly();
  const [newCategory, setNewCategory] = useState('');
  const [selectedFood, setSelectedFood] = useState<string[]>(initial?.foodCategories ?? []);
  const [selectedMeals, setSelectedMeals] = useState<string[]>(initial?.mealTypes ?? []);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(initial?.ingredients ?? []);
  const [steps, setSteps] = useState<string[]>(initial?.steps ?? []);
  const [saving, setSaving] = useState(false);
  const [ingredientIndex, setIngredientIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  const availableCategories = [...new Set([...foodCategories, ...data.recipes.flatMap((recipe) => recipe.foodCategories), ...selectedFood])];

  function addCategory() {
    const title = newCategory.trim();
    if (!title) return;
    const existing = availableCategories.find((category) => normalize(category) === normalize(title));
    const category = existing ?? title;
    setSelectedFood((current) => current.includes(category) ? current : [...current, category]);
    setNewCategory('');
  }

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

  return <View style={{ gap: 20 }}>
      <SheetAccordion icon="food" title="Datos básicos" detail={basicSummary} defaultExpanded>
        <Field label="Nombre de la receta *" value={title} onChangeText={setTitle} placeholder="Ej. Pollo al horno con verduras" returnKeyType="next" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Tiempo en min" value={minutes} onChangeText={setMinutes} placeholder="35" keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Raciones" value={servings} onChangeText={setServings} placeholder="2" keyboardType="number-pad" /></View>
        </View>
      </SheetAccordion>

      <SheetAccordion icon="category" title="Tipo de comida" detail={selectedFood.length ? selectedFood.join(' · ') : 'Elige una o varias categorías'}>
        <TagPicker values={availableCategories} selected={selectedFood} onToggle={(value) => toggle(selectedFood, setSelectedFood, value)} />
        <Field label="Nueva categoría" placeholder="Ej. Para llevar" value={newCategory} onChangeText={setNewCategory} maxLength={40} onSubmitEditing={addCategory} />
        <Button title="Añadir categoría" icon="plus" kind="add" disabled={!newCategory.trim()} onPress={addCategory} />
      </SheetAccordion>

      <SheetAccordion icon="sun" title="Momento del día" detail={selectedMeals.length ? selectedMeals.join(' · ') : 'Desayuno, almuerzo, merienda o cena'}>
        <TagPicker values={mealTypes} selected={selectedMeals} onToggle={(value) => toggle(selectedMeals, setSelectedMeals, value)} />
      </SheetAccordion>

      <SheetAccordion icon="ingredients" title="Ingredientes" detail={ingredients.length + ' en la receta'} defaultExpanded>
        <EntryNavigator index={ingredientIndex} count={ingredients.length} noun="Ingrediente" onSelect={setIngredientIndex}
          onAdd={() => { setIngredientIndex(ingredients.length); setIngredients([...ingredients, { name: '', quantity: '', unit: '' }]); }} />
        {ingredients[ingredientIndex] ? <IngredientEditorRow key={ingredientIndex} ingredient={ingredients[ingredientIndex]} index={ingredientIndex}
          onChange={(patch) => updateIngredient(ingredientIndex, patch)}
          onRemove={() => { setIngredients(ingredients.filter((_, i) => i !== ingredientIndex)); setIngredientIndex(Math.max(0, Math.min(ingredientIndex, ingredients.length - 2))); }} /> : null}
      </SheetAccordion>

      <SheetAccordion icon="preparation" title="Preparación" detail={steps.length + ' pasos'}>
        <EntryNavigator index={stepIndex} count={steps.length} noun="Paso" onSelect={setStepIndex}
          onAdd={() => { setStepIndex(steps.length); setSteps([...steps, '']); }} />
        {steps[stepIndex] !== undefined ? <>
          <Field key={stepIndex} autoGrow label="Instrucciones" accessibilityLabel={'Paso ' + (stepIndex + 1)} value={steps[stepIndex]}
            onChangeText={(value) => updateStep(stepIndex, value)} placeholder="Describe qué hacer" multiline textAlignVertical="top" />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
            {stepIndex > 0 ? <IconButton icon="arrowUp" label="Subir paso" onPress={() => { setSteps(moveItem(steps, stepIndex, stepIndex - 1)); setStepIndex(stepIndex - 1); }} /> : null}
            {stepIndex + 1 < steps.length ? <IconButton icon="arrowDown" label="Bajar paso" onPress={() => { setSteps(moveItem(steps, stepIndex, stepIndex + 1)); setStepIndex(stepIndex + 1); }} /> : null}
            <IconButton icon="trash" label="Eliminar paso" onPress={() => { setSteps(steps.filter((_, i) => i !== stepIndex)); setStepIndex(Math.max(0, Math.min(stepIndex, steps.length - 2))); }} />
          </View>
        </> : null}
      </SheetAccordion>

      <SheetAccordion icon="receipt" title="Notas" detail={description ? 'Nota guardada' : 'Trucos, sustituciones y consejos'}>
        <Field autoGrow label="Notas de la receta" value={description} onChangeText={setDescription} placeholder="Escribe aquí tus notas..." multiline textAlignVertical="top" />
      </SheetAccordion>
      <SheetAccordion icon="link" title="Vídeo" detail={videoUrl ? 'Enlace añadido · se verá en la receta' : 'Añade un vídeo de YouTube o TikTok'}>
        <Field label="Enlace de YouTube o TikTok" value={videoUrl} onChangeText={setVideoUrl} placeholder="https://youtu.be/..." keyboardType="url" autoCapitalize="none" autoCorrect={false} />
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>Puedes ver el vídeo en la ficha o abrir el enlace original.</Text>
      </SheetAccordion>
      <Button title={initial ? 'Guardar cambios' : 'Guardar receta'} icon="save" loading={saving} disabled={!title.trim()} onPress={async () => {
        const url = videoUrl.trim();
        if (url && !isRecipeVideoUrl(url)) { showDialog('Enlace no compatible', 'Añade un enlace de YouTube o TikTok que empiece por https://.'); return; }
        if (ingredients.some((item) => !item.name.trim())) { showDialog('Falta un ingrediente', 'Completa el nombre de cada ingrediente o elimina las filas vacías.'); return; }
        if (steps.some((step) => !step.trim())) { showDialog('Falta un paso', 'Completa cada paso de preparación o elimina los pasos vacíos.'); return; }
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
          setNewCategory(''); setSelectedFood([]); setSelectedMeals([]); setIngredients([]); setSteps([]); setIngredientIndex(0); setStepIndex(0);
        }
      }} />
  </View>;
}

function EntryNavigator({ index, count, noun, onSelect, onAdd }: { index: number; count: number; noun: string; onSelect: (index: number) => void; onAdd: () => void }) {
  const c = useTheme(useOwnly().themeMode);
  const addLabel = 'Añadir ' + noun.toLowerCase();
  if (!count) return <Button title={addLabel} icon="plus" kind="add" onPress={onAdd} />;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: c.blueSoft, borderRadius: 15 }}>
      {index > 0 ? <IconButton icon="back" tone="soft" label={noun + ' anterior'} onPress={() => onSelect(index - 1)} /> : <View style={{ width: 48 }} />}
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: c.blue, fontSize: 14, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] }}>{index + 1} de {count}</Text>
      {index + 1 < count ? <IconButton icon="arrow" tone="soft" label={noun + ' siguiente'} onPress={() => onSelect(index + 1)} /> : <View style={{ width: 48 }} />}
    </View>
    <IconButton icon="plus" label={addLabel} onPress={onAdd} />
  </View>;
}

function IngredientEditorRow({ ingredient, index, onChange, onRemove }: { ingredient: RecipeIngredient; index: number; onChange: (patch: Partial<RecipeIngredient>) => void; onRemove: () => void }) {
  const { themeMode } = useOwnly();
  const c = useTheme(themeMode);
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const category = ingredientCategory(ingredient);
  const unitOptions = ingredient.unit && !ingredientUnits.includes(ingredient.unit) ? [ingredient.unit, ...ingredientUnits] : ingredientUnits;
  return <View style={{ padding: 13, gap: 11, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <Field containerStyle={{ flex: 1, minWidth: 0 }} label="Ingrediente *" accessibilityLabel={'Ingrediente ' + (index + 1)} value={ingredient.name} onChangeText={(name) => onChange({ name })} placeholder="Ej. Tomate" />
      <Pressable accessibilityRole="button" accessibilityLabel={'Eliminar ingrediente ' + (index + 1)} onPress={onRemove} style={{ width: 48, minHeight: 50, borderRadius: 14, backgroundColor: c.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" color={c.red} size={19} /></Pressable>
    </View>
    <View style={{ gap: 6 }}>
      <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>Categoría</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={'Categoría: ' + category.label} accessibilityState={{ expanded: categoriesOpen }}
        onPress={() => { setUnitsOpen(false); setCategoriesOpen((open) => !open); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.surfaceAlt }}>
        <Icon name={category.icon} color={c.primary} size={20} />
        <Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{category.label}</Text>
        <Icon name={categoriesOpen ? 'chevronDown' : 'chevronRight'} color={c.muted} size={18} />
      </Pressable>
      {categoriesOpen ? <View accessibilityRole="radiogroup" style={{ borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 8 }}>
        {Object.entries(ingredientCategories).map(([id, option]) => {
          const selected = option === category;
          return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => { onChange({ category: id as IngredientCategory }); setCategoriesOpen(false); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 8 }}>
            <Icon name={option.icon} color={c.primary} size={19} />
            <Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{option.label}</Text>
            {selected ? <Icon name="check" color={c.primary} size={18} /> : null}
          </Pressable>;
        })}
      </View> : null}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ flex: 0.85 }}><Field label="Cantidad" value={ingredient.quantity} onChangeText={(quantity) => onChange({ quantity })} placeholder="250" keyboardType="decimal-pad" /></View>
      <View style={{ flex: 1.15, gap: 8 }}>
        <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>Unidad</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Unidad del ingrediente ${index + 1}`} accessibilityState={{ expanded: unitsOpen }} onPress={() => { setCategoriesOpen(false); setUnitsOpen((open) => !open); }} style={({ pressed }) => [{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 13, borderRadius: 14, backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: unitsOpen ? c.primary : c.line, opacity: pressed ? 0.88 : 1 }]}>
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

export function RecipeDetail({ recipe }: { recipe: Recipe }) {
  const showDialog = useDialog();
  const { addTask, addItem, data, themeMode } = useOwnly();
  const c = useTheme(themeMode);
  const router = useRouter();
  const [date, setDate] = useState('');
  const [planning, setPlanning] = useState(false);
  const [buying, setBuying] = useState(false);
  const meal = recipe;
  const parsedDate = new Date(date + 'T12:00:00Z');
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(+parsedDate) && parsedDate.toISOString().slice(0, 10) === date;

  async function planMeal() {
    setPlanning(true);
    try {
      await addTask({ title: 'Cocinar: ' + meal.title, category: 'Otro', dueDate: date, notes: meal.servings ? meal.servings + ' raciones' : '', completed: false });
      router.dismissTo({ pathname: '/(tabs)/listas', params: { area: 'calendar', date } });
    } catch {
      showDialog('No se ha planificado la comida', 'Comprueba la conexión y vuelve a intentarlo.');
    } finally {
      setPlanning(false);
    }
  }

  async function addIngredients() {
    const pending = new Set(data.items.filter((item) => item.type === 'shopping' && !item.checked).map((item) => normalize(item.title)));
    setBuying(true);
    try {
      let added = 0;
      for (const ingredient of meal.ingredients) {
        const title = [ingredient.name, ingredient.quantity, ingredient.unit].filter(Boolean).join(' ');
        const key = normalize(title);
        if (!ingredient.name.trim() || pending.has(key)) continue;
        await addItem({ type: 'shopping', title });
        pending.add(key);
        added++;
      }
      showDialog(added ? 'Ingredientes añadidos' : 'Los ingredientes ya están en la lista', 'Puedes revisarlos en Compra.');
    } catch {
      showDialog('La lista puede haberse actualizado parcialmente', 'Vuelve a intentarlo para añadir los ingredientes que faltan.');
    } finally {
      setBuying(false);
    }
  }
  const embedUrl = recipe.videoUrl && isRecipeVideoUrl(recipe.videoUrl) ? getEmbedUrl(recipe.videoUrl) : undefined;
  const tags = [...new Set([...recipe.foodCategories, ...recipe.mealTypes])];

  return <View style={{ gap: 16 }}>
    {recipe.minutes || recipe.servings || tags.length ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      {recipe.minutes ? <MetaPill icon="clock" label={recipe.minutes + ' min'} /> : null}
      {recipe.servings ? <MetaPill icon="food" label={recipe.servings + ' raciones'} /> : null}
      {tags.map((tag) => <Tag key={tag} label={tag} selected />)}
    </View> : null}

    {recipe.ingredients.length ? <SheetAccordion icon="ingredients" title="Ingredientes" detail={recipe.ingredients.length + ' en la receta'} defaultExpanded>
      <View>
        {recipe.ingredients.map((ingredient, index) => <View key={ingredient.name + index} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: index < recipe.ingredients.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
          <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft }}>
            <Icon name={ingredientCategory(ingredient).icon} color={c.primary} size={20} />
          </View>
          <Text style={{ flex: 1, color: c.text, fontSize: 15 }}>{ingredient.name}</Text>
          <Text style={{ color: c.muted, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{[ingredient.quantity, ingredient.unit].filter(Boolean).join(' ')}</Text>
        </View>)}
      </View>
      <Button title="Añadir ingredientes a la compra" icon="basket" kind="add" loading={buying} onPress={() => void addIngredients()} />
    </SheetAccordion> : null}

    {recipe.steps.length ? <SheetAccordion icon="preparation" title="Preparación" detail={recipe.steps.length + (recipe.steps.length === 1 ? ' paso' : ' pasos')} defaultExpanded>
      <View>
        {recipe.steps.map((step, index) => <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 13, borderBottomWidth: index < recipe.steps.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
          <View style={{ minWidth: 32, minHeight: 32, paddingHorizontal: 5, borderRadius: 10, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text accessibilityLabel={'Paso ' + (index + 1)} style={{ color: c.blue, fontSize: 14, fontWeight: '700' }}>{index + 1}</Text>
          </View>
          <Text selectable style={{ flex: 1, color: c.text, fontSize: 16, lineHeight: 24, paddingTop: 3 }}>{step}</Text>
        </View>)}
      </View>
    </SheetAccordion> : null}

    {recipe.description ? <SheetAccordion icon="receipt" title="Notas"><Text selectable style={{ color: c.text, fontSize: 15, lineHeight: 23 }}>{recipe.description}</Text></SheetAccordion> : null}
    {embedUrl && recipe.videoUrl ? <SheetAccordion icon="play" title="Vídeo de la receta"><RecipeVideo embedUrl={embedUrl} originalUrl={recipe.videoUrl} /></SheetAccordion> : null}
    {!recipe.ingredients.length && !recipe.steps.length && !recipe.description && !embedUrl ? <EmptyState icon="food" title="Añade los detalles" detail="Edita la receta para guardar ingredientes, pasos y notas." /> : null}

    <SheetAccordion icon="calendar" title="Planificar para un día">
      <DateField label="Fecha de la comida" value={date} onChange={setDate} />
      <Button title="Añadir al calendario" icon="calendar" loading={planning} disabled={!validDate} kind="add" onPress={() => void planMeal()} />
    </SheetAccordion>
  </View>;
}

const ingredientCategories: Record<IngredientCategory, { label: string; icon: IconName }> = {
  vegetable: { label: 'Verdura', icon: 'vegetable' },
  meat: { label: 'Carne', icon: 'meat' },
  fish: { label: 'Pescado y marisco', icon: 'fish' },
  seasoning: { label: 'Condimento', icon: 'seasoning' },
  fruit: { label: 'Fruta', icon: 'fruit' },
  dairy: { label: 'Lácteo', icon: 'dairy' },
  grain: { label: 'Cereal o legumbre', icon: 'grain' },
  other: { label: 'Otro', icon: 'ingredients' },
};

const ingredientIcons: [IngredientCategory, RegExp][] = [
  ['seasoning', /\b(sal|pimienta|pimenton|comino|oregano|canela|curry|romero|perejil|cilantro|aceite|vinagre|salsa|especias|tomillo|laurel|azucar)\b/],
  ['fish', /\b(pescado|salmon|merluza|atun|bacalao|sardinas?|anchoas?|gambas?|langostinos?|lubina|trucha|calamar(?:es)?|mejillones?|dorada|marisco)\b/],
  ['meat', /\b(carne|pollo|pavo|ternera|cerdo|cordero|jamon|bacon|tocino|chorizo|salchichas?|res)\b/],
  ['vegetable', /\b(verduras?|hortalizas?|tomates?|cebollas?|ajos?|pimientos?|zanahorias?|patatas?|brocoli|calabacin(?:es)?|lechuga|espinacas?|pepinos?|berenjenas?|calabaza|puerros?|champinon(?:es)?)\b/],
  ['fruit', /\b(frutas?|manzanas?|peras?|limon(?:es)?|naranjas?|platanos?|fresas?|uvas?|mango|pina|aguacates?)\b/],
  ['dairy', /\b(leche|queso|yogur(?:es)?|mantequilla|nata|crema)\b/],
  ['grain', /\b(arroz|pasta|harina|avena|pan|trigo|quinoa|lentejas?|garbanzos?|judias?|frijoles?)\b/],
];

function ingredientCategory(ingredient: RecipeIngredient) {
  const explicit = ingredient.category && ingredientCategories[ingredient.category];
  if (explicit) return explicit;
  const key = normalize(ingredient.name);
  const inferred = ingredientIcons.find(([, pattern]) => pattern.test(key))?.[0] ?? 'other';
  return ingredientCategories[inferred];
}

function RecipeVideo({ embedUrl, originalUrl }: { embedUrl: string; originalUrl: string }) {
  const showDialog = useDialog();
  const [failed, setFailed] = useState(false);
  const youtube = new URL(embedUrl).hostname === 'www.youtube-nocookie.com';
  const appOrigin = 'https://com.ownly.app';
  const playerUrl = embedUrl + '&origin=' + encodeURIComponent(appOrigin);
  const source = youtube ? {
    baseUrl: appOrigin + '/',
    html: '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"></head><body style="margin:0;background:#000"><iframe title="YouTube" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen src="' + playerUrl.replace(/&/g, '&amp;') + '"></iframe></body></html>',
  } : { uri: embedUrl };
  return <>
    {!failed ? <View style={{ overflow: 'hidden', borderRadius: 14, backgroundColor: '#000', aspectRatio: 16 / 9, minHeight: 200 }}>
      <WebView source={source} style={{ flex: 1, backgroundColor: '#000' }} originWhitelist={['https://*', 'about:blank']} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction mixedContentMode="never" onError={() => setFailed(true)} onHttpError={({ nativeEvent }) => { if (nativeEvent.url === embedUrl) setFailed(true); }} />
    </View> : null}
    <Button title={youtube ? 'Abrir en YouTube' : 'Abrir vídeo original'} icon="external" kind="secondary" onPress={() => {
      void Linking.openURL(originalUrl).catch(() => showDialog('No se ha abierto el vídeo', 'Comprueba el enlace de la receta.'));
    }} />
  </>;
}

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  const c = useTheme(useOwnly().themeMode);
  return <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>{hint ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 16 }}>{hint}</Text> : null}</View>;
}

export function TagPicker({ values, selected, onToggle }: { values: string[]; selected: string[]; onToggle: (value: string) => void }) {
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
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && /(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)tiktok\.com$/.test(host);
  } catch { return false; }
}

function getEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host.endsWith('youtu.be')) {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?playsinline=1` : value;
    }
    if (host.endsWith('youtube.com')) {
      const id = url.searchParams.get('v') ?? url.pathname.match(/\/(?:shorts|embed|live)\/([^/?]+)/)?.[1];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?playsinline=1` : value;
    }
    if (host.endsWith('tiktok.com')) {
      const id = url.pathname.match(/\/video\/(\d+)/)?.[1] ?? url.pathname.match(/\/player\/v1\/(\d+)/)?.[1];
      return id ? `https://www.tiktok.com/player/v1/${id}?controls=1&autoplay=0` : value;
    }
    return value;
  } catch { return value; }
}
