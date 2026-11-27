import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';
import { emptyData } from '@/data/empty';
import { authenticateBiometric, biometricAvailability, consumeBiometricSignup, readBiometricLink, writeBiometricEnabled } from '@/lib/biometrics';
import { supabase, supabaseReady } from '@/lib/supabase';
import type { Home, HomePhoto, HomeTask, InventoryItem, ListItem, OwnlyData, Recipe, Transaction } from '@/types';

type NewTransaction = Omit<Transaction, 'id'>;
type NewItem = Omit<ListItem, 'id' | 'createdAt' | 'checked'>;
type NewRecipe = Omit<Recipe, 'id' | 'favorite'>;
type NewInventoryItem = Omit<InventoryItem, 'id'>;
type NewHomeTask = Omit<HomeTask, 'id'>;

type OwnlyContextValue = {
  data: OwnlyData;
  session: Session | null;
  ready: boolean;
  remoteReady: boolean;
  syncing: boolean;
  syncError: string | null;
  refreshRemote: () => Promise<void>;
  themeMode: 'light' | 'dark' | 'system';
  setThemeMode: (mode: 'light' | 'dark' | 'system') => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  changePassword: (password: string) => Promise<void>;
  authNotice: string | null;
  clearAuthNotice: () => void;
  biometricReady: boolean;
  biometricEnabled: boolean;
  biometricUnlocked: boolean;
  biometricPasswordFallback: boolean;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  unlockWithBiometric: () => Promise<'success' | 'cancelled' | 'failed'>;
  showPasswordLoginWithBiometric: () => void;
  returnToBiometricLogin: () => void;
  addTransaction: (entry: NewTransaction) => Promise<void>;
  updateTransaction: (id: string, entry: NewTransaction) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  addItem: (entry: NewItem) => Promise<void>;
  updateItem: (id: string, entry: NewItem & { checked: boolean }) => Promise<void>;
  toggleItem: (id: string, checked: boolean) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  addInventoryItem: (entry: NewInventoryItem) => Promise<void>;
  updateInventoryItem: (id: string, entry: NewInventoryItem) => Promise<void>;
  removeInventoryItem: (id: string) => Promise<void>;
  addInventoryToShopping: (item: InventoryItem) => Promise<void>;
  addTask: (entry: NewHomeTask) => Promise<void>;
  updateTask: (id: string, entry: NewHomeTask) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  addRecipe: (entry: NewRecipe) => Promise<void>;
  updateRecipe: (id: string, entry: NewRecipe) => Promise<void>;
  removeRecipe: (id: string) => Promise<void>;
  toggleRecipeFavorite: (id: string, favorite: boolean) => Promise<void>;
  updateHome: (patch: Partial<Home>) => Promise<void>;
  deleteHome: () => Promise<void>;
  addHomePhoto: (photo: HomePhoto, localUri: string) => Promise<void>;
  removeHomePhoto: (id: string) => Promise<void>;
};

const OwnlyContext = createContext<OwnlyContextValue | null>(null);

export function OwnlyProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OwnlyData>(emptyData);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!supabaseReady);
  const [dataReady, setDataReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [themeMode, setThemeModeState] = useState<'light' | 'dark' | 'system'>('system');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [biometricReady, setBiometricReady] = useState(false);
  const [biometricOwnerId, setBiometricOwnerId] = useState<string | null>(null);
  const [legacyBiometricEnabled, setLegacyBiometricEnabled] = useState(false);
  const [biometricUnlocked, setBiometricUnlocked] = useState(true);
  const [biometricPasswordFallback, setBiometricPasswordFallback] = useState(false);
  const biometricUserRef = useRef<string | null>(null);
  const biometricSignupUserRef = useRef<string | null>(null);

  const userId = session?.user.id ?? null;
  const biometricEnabled = !!userId && (biometricOwnerId === userId || (legacyBiometricEnabled && biometricOwnerId === null));
  const ready = authReady && (!session || dataReady);
  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  useEffect(() => {
    void readBiometricLink().then(({ userId: ownerId, legacyEnabled }) => {
      setBiometricOwnerId(ownerId);
      setLegacyBiometricEnabled(legacyEnabled);
    }).catch((error) => {
      setSyncError(error instanceof Error ? error.message : 'No se pudo leer la opción biométrica.');
    }).finally(() => setBiometricReady(true));
  }, []);

  // Migrate older installs that stored only a device-wide boolean by binding
  // that existing preference to the account already present on this device.
  useEffect(() => {
    if (!biometricReady || !userId || !legacyBiometricEnabled || biometricOwnerId) return;
    void writeBiometricEnabled(true, userId).then(() => {
      setBiometricOwnerId(userId);
      setLegacyBiometricEnabled(false);
    }).catch((error) => {
      setSyncError(error instanceof Error ? error.message : 'No se pudo vincular la biometría con esta cuenta.');
    });
  }, [biometricReady, userId, legacyBiometricEnabled, biometricOwnerId]);

  useEffect(() => {
    if (!biometricReady || !userId || !biometricOwnerId || biometricOwnerId === userId) return;
    void writeBiometricEnabled(false).then(() => {
      setBiometricOwnerId(null);
      setLegacyBiometricEnabled(false);
    }).catch((error) => {
      setSyncError(error instanceof Error ? error.message : 'No se pudo desvincular la biometría de la cuenta anterior.');
    });
  }, [biometricReady, userId, biometricOwnerId]);

  useEffect(() => {
    if (!biometricReady) return;
    if (!userId) {
      biometricUserRef.current = null;
      setBiometricUnlocked(true);
      return;
    }
    if (biometricUserRef.current !== userId) {
      biometricUserRef.current = userId;
      setBiometricUnlocked(!biometricEnabled);
    }
  }, [userId, biometricReady, biometricEnabled]);

  useEffect(() => {
    if (!userId) {
      biometricSignupUserRef.current = null;
      return;
    }
    if (biometricSignupUserRef.current === userId) return;
    biometricSignupUserRef.current = userId;
    let mounted = true;
    void consumeBiometricSignup().then(async (pending) => {
      if (!pending || !mounted) return;
      const availability = await biometricAvailability();
      if (!availability.available) return;
      await writeBiometricEnabled(true, userId);
      if (mounted) {
        setBiometricOwnerId(userId);
        setBiometricUnlocked(true);
      }
    }).catch((error) => {
      if (mounted) setSyncError(error instanceof Error ? error.message : 'No se pudo activar el acceso biométrico.');
    });
    return () => { mounted = false; };
  }, [userId]);

  const enableBiometric = useCallback(async () => {
    if (!userId) throw new Error('Inicia sesión antes de vincular la biometría con una cuenta.');
    const availability = await biometricAvailability();
    if (!availability.hardware) throw new Error('Este dispositivo no tiene sensor biométrico.');
    if (!availability.enrolled) throw new Error('Configura primero una huella o reconocimiento facial en los ajustes del móvil.');
    const result = await authenticateBiometric();
    if (!result.success) return false;
    await writeBiometricEnabled(true, userId);
    setBiometricOwnerId(userId);
    setLegacyBiometricEnabled(false);
    setBiometricUnlocked(true);
    return true;
  }, [userId]);

  const disableBiometric = useCallback(async () => {
    await writeBiometricEnabled(false);
    setBiometricOwnerId(null);
    setLegacyBiometricEnabled(false);
    setBiometricUnlocked(true);
  }, []);

  const unlockWithBiometric = useCallback(async () => {
    const result = await authenticateBiometric();
    if (result.success) {
      setBiometricPasswordFallback(false);
      setBiometricUnlocked(true);
      return 'success' as const;
    }
    if (result.error === 'user_cancel' || result.error === 'user_fallback') {
      setBiometricPasswordFallback(true);
      return 'cancelled' as const;
    }
    return 'failed' as const;
  }, []);
  const showPasswordLoginWithBiometric = useCallback(() => setBiometricPasswordFallback(true), []);
  const returnToBiometricLogin = useCallback(() => setBiometricPasswordFallback(false), []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let mounted = true;
    void client.auth.getSession().then(({ data: result, error }) => {
      if (!mounted) return;
      if (error) setSyncError(error.message);
      setSession(result.session);
      setAuthReady(true);
    }).catch((error) => {
      if (mounted) {
        setSyncError(error instanceof Error ? error.message : 'No se pudo recuperar la sesión.');
        setAuthReady(true);
      }
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => {
      // USER_UPDATED and TOKEN_REFRESHED keep the same user. The data-loading
      // effect below is keyed by userId, so only update the session here;
      // clearing dataReady for profile changes would leave the app loading
      // forever because userId would not change and trigger another load.
      setSession(next);
      setSyncError(null);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let mounted = true;
    const handledUrls = new Set<string>();

    async function handleAuthUrl(url: string) {
      if (!mounted || !client || handledUrls.has(url)) return;
      handledUrls.add(url);
      const { queryParams } = Linking.parse(url);
      const hashParams = new URLSearchParams(url.split('#')[1]?.split('?')[0] ?? '');
      const param = (name: string) => {
        const value = queryParams?.[name];
        return typeof value === 'string' ? value : hashParams.get(name) ?? undefined;
      };

      try {
        const errorDescription = param('error_description') ?? param('error');
        if (errorDescription) throw new Error(errorDescription.replace(/\+/g, ' '));

        const code = param('code');
        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const accessToken = param('access_token');
          const refreshToken = param('refresh_token');
          if (!accessToken || !refreshToken) return;
          const { error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          if (error) throw error;
        }

        if (mounted) setAuthNotice('Tu correo está confirmado y ya has iniciado sesión.');
      } catch (error) {
        if (mounted) setSyncError(error instanceof Error ? error.message : 'No se pudo confirmar el correo.');
      }
    }

    const subscription = Linking.addEventListener('url', ({ url }) => { void handleAuthUrl(url); });
    void Linking.getInitialURL().then((url) => { if (url) return handleAuthUrl(url); }).catch((error) => {
      if (mounted) setSyncError(error instanceof Error ? error.message : 'No se pudo abrir el enlace de confirmación.');
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!userId || !supabase) {
      setData(emptyData);
      setDataReady(true);
      setSyncing(false);
      return () => { mounted = false; };
    }

    setData(emptyData);
    setDataReady(false);
    setSyncing(true);
    void loadRemote(userId).then((remote) => {
      if (mounted) {
        setData(remote);
        setSyncError(null);
      }
    }).catch((error) => {
      if (mounted) setSyncError(error instanceof Error ? error.message : 'No se han podido cargar los datos de Supabase.');
    }).finally(() => {
      if (mounted) { setDataReady(true); setSyncing(false); }
    });
    return () => { mounted = false; };
  }, [userId]);

  const requireClient = useCallback(() => {
    if (!supabase || !session) throw new Error('Inicia sesión en Supabase para guardar tus datos.');
    return { client: supabase, userId: session.user.id };
  }, [session]);

  const refreshRemote = useCallback(async () => {
    if (!userId || !supabase) return;
    setSyncing(true);
    try {
      setData(await loadRemote(userId));
      setSyncError(null);
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'No se han podido cargar los datos de Supabase.');
    } finally { setSyncing(false); }
  }, [userId]);

  const value = useMemo<OwnlyContextValue>(() => ({
    data, session, ready, remoteReady: supabaseReady, syncing, syncError, refreshRemote, themeMode,
    authNotice,
    clearAuthNotice,
    biometricReady, biometricEnabled, biometricUnlocked, biometricPasswordFallback, enableBiometric, disableBiometric, unlockWithBiometric, showPasswordLoginWithBiometric, returnToBiometricLogin,
    setThemeMode: setThemeModeState,
    signIn: async (email, password) => {
      if (!supabase) throw new Error('Supabase no está configurado.');
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setBiometricPasswordFallback(false);
      setBiometricUnlocked(true);
    },
    signUp: async (email, password) => {
      if (!supabase) throw new Error('Supabase no está configurado.');
      const { data: result, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: Linking.createURL('/') },
      });
      if (error) throw error;
      return !result.session;
    },
    signOut: async () => {
      if (!supabase) return;
      if (biometricEnabled) {
        setBiometricPasswordFallback(false);
        setBiometricUnlocked(false);
        return;
      }
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
    updateDisplayName: async (name) => {
      const { client } = requireClient();
      const { data: result, error } = await client.auth.updateUser({ data: { display_name: name.trim() } });
      if (error) throw error;
      setSession((current) => current ? { ...current, user: result.user } : current);
    },
    changePassword: async (password) => {
      const { client } = requireClient();
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
    },
    addTransaction: async (entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('transactions').insert({
        user_id: userId, title: entry.title, category: entry.category,
        amount: entry.amount, kind: entry.kind, occurred_at: entry.date,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, transactions: [{ ...entry, id: row.id }, ...current.transactions] }));
    },
    updateTransaction: async (id, entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('transactions').update({
        title: entry.title, category: entry.category, amount: entry.amount, kind: entry.kind, occurred_at: entry.date,
      }).eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, transactions: current.transactions.map((item) => item.id === row.id ? { ...entry, id: row.id } : item) }));
    },
    removeTransaction: async (id) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('transactions').delete().eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, transactions: current.transactions.filter((item) => item.id !== row.id) }));
    },
    addItem: async (entry) => {
      const { client, userId } = requireClient();
      const createdAt = new Date().toISOString();
      const { data: row, error } = await client.from('list_items').insert({
        user_id: userId, title: entry.title, item_type: entry.type, estimated_price: entry.price ?? null,
        inventory_item_id: entry.inventoryId ?? null, purchase_quantity: entry.purchaseQuantity ?? 1,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, items: [{ ...entry, id: row.id, createdAt, checked: false }, ...current.items] }));
    },
    updateItem: async (id, entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('list_items').update({
        title: entry.title, item_type: entry.type, estimated_price: entry.price ?? null, is_checked: entry.checked,
        inventory_item_id: entry.inventoryId ?? null, purchase_quantity: entry.purchaseQuantity ?? 1,
      }).eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, items: current.items.map((item) => item.id === row.id ? { ...entry, id: row.id, createdAt: item.createdAt } : item) }));
    },
    toggleItem: async (id, checked) => {
      const { client, userId } = requireClient();
      const item = data.items.find((entry) => entry.id === id);
      if (!item || item.checked === checked) return;
      const inventoryItem = item.inventoryId ? data.inventory.find((entry) => entry.id === item.inventoryId) : undefined;
      const oldQuantity = inventoryItem?.quantity;
      const nextQuantity = inventoryItem
        ? Math.max(0, inventoryItem.quantity + (checked ? 1 : -1) * (item.purchaseQuantity ?? 1))
        : undefined;
      if (inventoryItem && nextQuantity !== undefined) {
        const { error: stockError } = await client.from('inventory_items').update({ quantity: nextQuantity }).eq('id', inventoryItem.id).eq('user_id', userId);
        if (stockError) throw stockError;
      }
      const { error } = await client.from('list_items').update({ is_checked: checked }).eq('id', id).eq('user_id', userId);
      if (error) {
        if (inventoryItem && oldQuantity !== undefined) await client.from('inventory_items').update({ quantity: oldQuantity }).eq('id', inventoryItem.id).eq('user_id', userId);
        throw error;
      }
      setData((current) => ({
        ...current,
        items: current.items.map((entry) => entry.id === id ? { ...entry, checked } : entry),
        inventory: inventoryItem && nextQuantity !== undefined ? current.inventory.map((entry) => entry.id === inventoryItem.id ? { ...entry, quantity: nextQuantity } : entry) : current.inventory,
      }));
    },
    removeItem: async (id) => {
      const { client } = requireClient();
      const { data: row, error } = await client.from('list_items').delete().eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, items: current.items.filter((item) => item.id !== row.id) }));
    },
    addInventoryItem: async (entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('inventory_items').insert({
        user_id: userId, name: entry.name, category: entry.category, quantity: entry.quantity,
        unit: entry.unit, min_quantity: entry.minQuantity, location: entry.location,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, inventory: [{ ...entry, id: row.id }, ...current.inventory] }));
    },
    updateInventoryItem: async (id, entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('inventory_items').update({
        name: entry.name, category: entry.category, quantity: entry.quantity, unit: entry.unit,
        min_quantity: entry.minQuantity, location: entry.location,
      }).eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      const { error: linkedError } = await client.from('list_items').update({ title: entry.name }).eq('inventory_item_id', row.id).eq('user_id', userId);
      if (linkedError) throw linkedError;
      setData((current) => ({ ...current, inventory: current.inventory.map((item) => item.id === row.id ? { ...entry, id: row.id } : item), items: current.items.map((item) => item.inventoryId === row.id ? { ...item, title: entry.name } : item) }));
    },
    removeInventoryItem: async (id) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('inventory_items').delete().eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, inventory: current.inventory.filter((item) => item.id !== row.id), items: current.items.map((item) => item.inventoryId === row.id ? { ...item, inventoryId: undefined } : item) }));
    },
    addInventoryToShopping: async (item) => {
      const { client, userId } = requireClient();
      const purchaseQuantity = Math.max(1, item.minQuantity - item.quantity);
      const createdAt = new Date().toISOString();
      const { data: row, error } = await client.from('list_items').insert({
        user_id: userId, title: item.name, item_type: 'shopping', inventory_item_id: item.id,
        purchase_quantity: purchaseQuantity,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, items: [{ id: row.id, title: item.name, type: 'shopping', checked: false, inventoryId: item.id, purchaseQuantity, createdAt }, ...current.items] }));
    },
    addTask: async (entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('home_tasks').insert({
        user_id: userId, title: entry.title, category: entry.category,
        due_date: entry.dueDate || null, notes: entry.notes, is_completed: entry.completed,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, tasks: [{ ...entry, id: row.id }, ...current.tasks] }));
    },
    updateTask: async (id, entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('home_tasks').update({
        title: entry.title, category: entry.category, due_date: entry.dueDate || null,
        notes: entry.notes, is_completed: entry.completed,
      }).eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, tasks: current.tasks.map((task) => task.id === row.id ? { ...entry, id: row.id } : task) }));
    },
    removeTask: async (id) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('home_tasks').delete().eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== row.id) }));
    },
    addRecipe: async (entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('recipes').insert({
        user_id: userId, title: entry.title, description: entry.description,
        minutes: entry.minutes ?? null, servings: entry.servings ?? null, food_categories: entry.foodCategories,
        meal_types: entry.mealTypes, ingredients: entry.ingredients, steps: entry.steps,
        video_url: entry.videoUrl || null,
      }).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, recipes: [{ ...entry, id: row.id, favorite: false }, ...current.recipes] }));
    },
    updateRecipe: async (id, entry) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('recipes').update({
        title: entry.title, description: entry.description, minutes: entry.minutes ?? null, video_url: entry.videoUrl || null,
        servings: entry.servings ?? null, food_categories: entry.foodCategories, meal_types: entry.mealTypes,
        ingredients: entry.ingredients, steps: entry.steps,
      }).eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, recipes: current.recipes.map((recipe) => recipe.id === row.id ? { ...entry, id: row.id, favorite: recipe.favorite } : recipe) }));
    },
    removeRecipe: async (id) => {
      const { client, userId } = requireClient();
      const { data: row, error } = await client.from('recipes').delete().eq('id', id).eq('user_id', userId).select('id').single();
      if (error) throw error;
      setData((current) => ({ ...current, recipes: current.recipes.filter((recipe) => recipe.id !== row.id) }));
    },
    toggleRecipeFavorite: async (id, favorite) => {
      const { client } = requireClient();
      const { error } = await client.from('recipes').update({ is_favorite: favorite }).eq('id', id);
      if (error) throw error;
      setData((current) => ({ ...current, recipes: current.recipes.map((recipe) => recipe.id === id ? { ...recipe, favorite } : recipe) }));
    },
    updateHome: async (patch) => {
      const { client, userId } = requireClient();
      const home = { ...data.home, ...patch };
      const { error } = await client.from('homes').upsert({
        user_id: userId, name: home.name, address: home.address,
        rent: home.rent, move_in: home.moveIn || null, notes: home.notes,
      }, { onConflict: 'user_id' });
      if (error) throw error;
      setData((current) => ({ ...current, home }));
    },
    deleteHome: async () => {
      const { client, userId } = requireClient();
      const { data: photos, error: readError } = await client.from('home_photos').select('storage_path').eq('user_id', userId);
      if (readError) throw readError;
      const paths = (photos ?? []).map((photo) => photo.storage_path);
      if (paths.length) {
        const { error: storageError } = await client.storage.from('home-photos').remove(paths);
        if (storageError) throw storageError;
      }
      const { error: photosError } = await client.from('home_photos').delete().eq('user_id', userId);
      if (photosError) throw photosError;
      const { error } = await client.from('homes').delete().eq('user_id', userId);
      if (error) throw error;
      setData((current) => ({ ...current, home: emptyData.home }));
    },
    addHomePhoto: async (photo, localUri) => {
      const { client, userId } = requireClient();
      const path = `${userId}/${photo.id}.jpg`;
      const file = await fetch(localUri);
      const body = await file.arrayBuffer();
      const { error: uploadError } = await client.storage.from('home-photos').upload(path, body, { contentType: 'image/jpeg', upsert: true });
      if (uploadError) throw uploadError;
      const { data: photoRow, error } = await client.from('home_photos').insert({ user_id: userId, storage_path: path, caption: photo.caption }).select('id').single();
      if (error) { await client.storage.from('home-photos').remove([path]); throw error; }
      const { data: signed } = await client.storage.from('home-photos').createSignedUrl(path, 60 * 60 * 24 * 180);
      if (!signed?.signedUrl) {
        await client.from('home_photos').delete().eq('id', photoRow.id);
        await client.storage.from('home-photos').remove([path]);
        throw new Error('No se ha podido preparar la foto para verla en la app.');
      }
      setData((current) => ({ ...current, home: { ...current.home, photos: [{ ...photo, id: photoRow.id, uri: signed.signedUrl }, ...current.home.photos] } }));
    },
    removeHomePhoto: async (id) => {
      const { client } = requireClient();
      const { data: row, error: selectError } = await client.from('home_photos').select('id,storage_path').eq('id', id).maybeSingle();
      if (selectError) throw selectError;
      if (row) {
        const { error: storageError } = await client.storage.from('home-photos').remove([row.storage_path]);
        if (storageError) throw storageError;
        const { error } = await client.from('home_photos').delete().eq('id', row.id);
        if (error) throw error;
      }
      setData((current) => ({ ...current, home: { ...current.home, photos: current.home.photos.filter((item) => item.id !== id) } }));
    },
  }), [data, session, ready, syncing, syncError, refreshRemote, themeMode, requireClient, authNotice, clearAuthNotice, biometricReady, biometricEnabled, biometricUnlocked, biometricPasswordFallback, enableBiometric, disableBiometric, unlockWithBiometric, showPasswordLoginWithBiometric, returnToBiometricLogin]);

  return <OwnlyContext.Provider value={value}>{children}</OwnlyContext.Provider>;
}

async function loadRemote(userId: string): Promise<OwnlyData> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const [transactions, items, inventory, tasks, recipes, homeQuery, photos] = await Promise.all([
    supabase.from('transactions').select('*').order('occurred_at', { ascending: false }),
    supabase.from('list_items').select('*').order('created_at', { ascending: false }),
    supabase.from('inventory_items').select('*').order('name', { ascending: true }),
    supabase.from('home_tasks').select('*').order('due_date', { ascending: true, nullsFirst: false }),
    supabase.from('recipes').select('*').order('created_at', { ascending: false }),
    supabase.from('homes').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('home_photos').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);
  const queryError = transactions.error ?? items.error ?? inventory.error ?? tasks.error ?? recipes.error ?? homeQuery.error ?? photos.error;
  if (queryError) throw queryError;
  const signedPhotos = await Promise.all((photos.data ?? []).map(async (row) => {
    const { data } = await supabase!.storage.from('home-photos').createSignedUrl(row.storage_path, 60 * 60 * 24 * 180);
    if (!data?.signedUrl) throw new Error('No se ha podido acceder a una de las fotos de tu vivienda.');
    return { id: row.id as string, caption: row.caption as string, uri: data.signedUrl };
  }));
  const homeRow = homeQuery.data;
  return {
    transactions: (transactions.data ?? []).map((row) => ({ id: row.id, title: row.title, category: row.category, amount: Number(row.amount), kind: row.kind, date: row.occurred_at })),
    items: (items.data ?? []).map((row) => ({ id: row.id, title: row.title, type: row.item_type, checked: row.is_checked, price: row.estimated_price ? Number(row.estimated_price) : undefined, inventoryId: row.inventory_item_id ?? undefined, purchaseQuantity: Number(row.purchase_quantity ?? 1), createdAt: row.created_at })),
    inventory: (inventory.data ?? []).map((row) => ({ id: row.id, name: row.name, category: row.category, quantity: Number(row.quantity), unit: row.unit, minQuantity: Number(row.min_quantity), location: row.location })),
    tasks: (tasks.data ?? []).map((row) => ({ id: row.id, title: row.title, category: row.category, dueDate: row.due_date ?? undefined, notes: row.notes ?? '', completed: row.is_completed })),
    recipes: (recipes.data ?? []).map((row) => ({
      id: row.id, title: row.title, description: row.description ?? '', minutes: row.minutes ?? undefined,
      servings: row.servings ?? undefined, foodCategories: row.food_categories ?? [], mealTypes: row.meal_types ?? [],
      ingredients: row.ingredients ?? [], steps: row.steps ?? [], videoUrl: row.video_url ?? undefined,
      favorite: row.is_favorite,
    })),
    home: homeRow ? { name: homeRow.name, address: homeRow.address ?? '', rent: Number(homeRow.rent ?? 0), moveIn: homeRow.move_in ?? '', notes: homeRow.notes ?? '', photos: signedPhotos } : { name: 'Mi vivienda', address: '', rent: 0, moveIn: '', notes: '', photos: signedPhotos },
  };
}

export function useOwnly() {
  const context = useContext(OwnlyContext);
  if (!context) throw new Error('useOwnly debe usarse dentro de OwnlyProvider.');
  return context;
}
