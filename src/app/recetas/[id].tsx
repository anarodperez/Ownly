import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { AppSectionHeader, EmptyState, Screen, Sheet } from '@/components/primitives';
import { useDialog } from '@/components/dialogs';
import { RecipeDetail, RecipeForm, type RecipeDraft } from '@/components/recipes';
import { useOwnly } from '@/providers/ownly-provider';

export default function RecipeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, session, syncing, updateRecipe } = useOwnly();
  const showDialog = useDialog();
  const [editing, setEditing] = useState(false);
  const recipe = data.recipes.find((item) => item.id === id);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/comidas');
  }

  if (!ready) return null;
  if (!session) return <Redirect href="/sign-in" />;
  if (!recipe) return <Screen header={<AppSectionHeader title="Receta" icon="food" onBack={goBack} />}>
    <EmptyState icon="food" title={syncing ? 'Cargando receta…' : 'Receta no disponible'} detail={syncing ? 'Estamos consultando tus recetas.' : 'Vuelve a Comidas para consultar tus recetas guardadas.'} />
  </Screen>;

  async function save(draft: RecipeDraft) {
    try {
      await updateRecipe(id, draft);
      setEditing(false);
      return true;
    } catch (error) {
      showDialog('No se ha guardado', error instanceof Error ? error.message : 'Comprueba tu conexión.');
      return false;
    }
  }

  return <Screen header={<AppSectionHeader title={recipe.title} icon="food" onBack={goBack} onEdit={() => setEditing(true)} />}>
    <RecipeDetail key={recipe.id} recipe={recipe} />
    <Sheet visible={editing} title="Editar receta" icon="food" onClose={() => setEditing(false)}>
      {editing ? <RecipeForm initial={recipe} onSave={save} /> : null}
    </Sheet>
  </Screen>;
}
