import type { OwnlyData } from '@/types';

const today = new Date();
const date = (day: number) => new Date(today.getFullYear(), today.getMonth(), day).toISOString();

export const demoData: OwnlyData = {
  transactions: [
    { id: 'demo-1', title: 'Nómina', category: 'Nómina', amount: 1840, kind: 'income', date: date(1) },
    { id: 'demo-2', title: 'Alquiler', category: 'Vivienda', amount: 720, kind: 'expense', date: date(2) },
    { id: 'demo-3', title: 'Compra semanal', category: 'Comida', amount: 48.65, kind: 'expense', date: date(4) },
    { id: 'demo-4', title: 'Abono transporte', category: 'Transporte', amount: 22.5, kind: 'expense', date: date(6) },
    { id: 'demo-5', title: 'Internet', category: 'Suministros', amount: 32, kind: 'expense', date: date(8) },
  ],
  items: [
    { id: 'demo-6', title: 'Leche', type: 'shopping', checked: false, createdAt: date(1) },
    { id: 'demo-7', title: 'Pasta', type: 'shopping', checked: true, createdAt: date(1) },
    { id: 'demo-8', title: 'Detergente', type: 'shopping', checked: false, createdAt: date(2) },
    { id: 'demo-9', title: 'Lámpara de pie', type: 'wish', checked: false, price: 59, createdAt: date(3) },
  ],
  inventory: [],
  tasks: [],
  recipes: [
    { id: 'demo-10', title: 'Pasta cremosa con setas', description: '', minutes: 20, servings: 2, foodCategories: ['Pasta', 'Vegetales'], mealTypes: ['Almuerzo', 'Cena'], ingredients: [{ name: 'Pasta', quantity: '180', unit: 'g' }, { name: 'Champiñones', quantity: '150', unit: 'g' }, { name: 'Nata', quantity: '100', unit: 'ml' }, { name: 'Sal', quantity: '1', unit: 'pizca' }], steps: ['Cuece la pasta en agua con sal.', 'Saltea los champiñones con ajo.', 'Añade la nata y mezcla con la pasta.'], favorite: true },
    { id: 'demo-11', title: 'Bowl de garbanzos', description: 'Ideal para preparar con antelación.', minutes: 25, servings: 2, foodCategories: ['Legumbres', 'Vegetales'], mealTypes: ['Almuerzo'], ingredients: [{ name: 'Garbanzos', quantity: '200', unit: 'g' }, { name: 'Arroz', quantity: '120', unit: 'g' }], steps: ['Cuece el arroz.', 'Tuesta los garbanzos con tus especias favoritas.', 'Sirve con verduras frescas.'], favorite: false },
  ],
  home: {
    name: 'Mi nuevo hogar',
    address: 'Añade aquí tu dirección',
    rent: 720,
    moveIn: '',
    notes: '',
    photos: [],
  },
};

export const emptyData: OwnlyData = {
  transactions: [],
  items: [],
  inventory: [],
  tasks: [],
  recipes: [],
  home: { name: 'Mi vivienda', address: '', rent: 0, moveIn: '', notes: '', photos: [] },
};
