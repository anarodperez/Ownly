import type { OwnlyData } from '@/types';

export const emptyData: OwnlyData = {
  transactions: [],
  items: [],
  inventory: [],
  tasks: [],
  recipes: [],
  home: { name: 'Mi vivienda', address: '', rent: 0, moveIn: '', notes: '', photos: [] },
};
