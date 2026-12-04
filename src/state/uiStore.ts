import { create } from 'zustand';

interface UIState {
  selectedMonth: string;
  persistenceNotice: string;
  transactionCategoryFilter: string;
  setSelectedMonth: (month: string) => void;
  setTransactionCategoryFilter: (categoryId: string) => void;
  setPersistenceNotice: (notice: string) => void;
}

const today = new Date();
const initialMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

export const useUIStore = create<UIState>((set) => ({
  selectedMonth: initialMonth,
  persistenceNotice: '',
  transactionCategoryFilter: 'all',
  setSelectedMonth: (selectedMonth) => set({ selectedMonth }),
  setTransactionCategoryFilter: (transactionCategoryFilter) => set({ transactionCategoryFilter }),
  setPersistenceNotice: (persistenceNotice) => set({ persistenceNotice }),
}));
