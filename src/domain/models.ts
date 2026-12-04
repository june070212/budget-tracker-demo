export type CurrencyCode = string;
export type TransactionKind = 'income' | 'expense';

export interface Settings {
  id: 'primary';
  currency: CurrencyCode;
  locale: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: TransactionKind;
  seeded: true;
  sortOrder: number;
}

export interface Transaction {
  id: string;
  kind: TransactionKind;
  amountMinor: bigint;
  categoryId: string;
  date: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
}

export interface CategoryBudget {
  id: string;
  month: string;
  categoryId: string;
  amountMinor: bigint;
  createdAt: string;
  updatedAt: string;
}
