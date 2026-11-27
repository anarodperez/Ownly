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
    { id: 'demo-10', title: 'Pasta cremosa con setas', description: 'Champiñones, ajo, nata y parmesano.', minutes: 20, favorite: true },
    { id: 'demo-11', title: 'Bowl de garbanzos', description: 'Garbanzos crujientes, arroz y verduras.', minutes: 25, favorite: false },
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
