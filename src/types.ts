export type Transaction = {
  id: string;
  title: string;
  category: 'Vivienda' | 'Luz' | 'Agua' | 'Gas' | 'Internet' | 'Suministros' | 'Comida' | 'Transporte' | 'Salud' | 'Ocio' | 'Otros' | 'Nómina';
  amount: number;
  kind: 'expense' | 'income';
  date: string;
};

export type ListItem = {
  id: string;
  title: string;
  type: 'shopping' | 'wish';
  checked: boolean;
  price?: number;
  inventoryId?: string;
  purchaseQuantity?: number;
  createdAt: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  location: 'Despensa' | 'Nevera' | 'Congelador' | 'Baño' | 'Limpieza' | 'Otro';
};

export type HomeTaskCategory = 'Limpieza' | 'Mantenimiento' | 'Compra' | 'Personal' | 'Otro';

export type HomeTask = {
  id: string;
  title: string;
  category: HomeTaskCategory;
  dueDate?: string;
  notes: string;
  completed: boolean;
};

export type IngredientCategory = 'vegetable' | 'meat' | 'fish' | 'seasoning' | 'fruit' | 'dairy' | 'grain' | 'other';

export type RecipeIngredient = {
  category?: IngredientCategory;
  name: string;
  quantity: string;
  unit: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  minutes?: number;
  servings?: number;
  foodCategories: string[];
  mealTypes: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  videoUrl?: string;
  favorite: boolean;
};

export type HomePhoto = { id: string; uri: string; caption: string };

export type Home = {
  name: string;
  address: string;
  rent: number;
  moveIn: string;
  notes: string;
  photos: HomePhoto[];
};

export type OwnlyData = {
  transactions: Transaction[];
  items: ListItem[];
  inventory: InventoryItem[];
  tasks: HomeTask[];
  recipes: Recipe[];
  home: Home;
};
