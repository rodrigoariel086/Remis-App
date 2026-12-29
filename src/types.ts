export type PaymentMethod = 'efectivo' | 'transferencia';

export interface Movement {
  id: string;
  amount: number;
  note: string;
  time: string;
  method?: PaymentMethod;
}

export interface RemisState {
  incomes: Movement[];
  expenses: Movement[];
  percentage: number;
  deductExpensesFromRender: boolean;
}

export interface HistoryDay {
  id: string;
  date: string;
  isoDate?: string;
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
  percentage: number;
  myMoney: number;
  toRender?: number;
  incomes?: Movement[];
  expenses?: Movement[];
}

export type TabId = 'today' | 'history' | 'settings';

export type ThemeMode = 'dark' | 'light';

export interface BackupPayload {
  version: number;
  exportedAt: string;
  state: RemisState;
  history: HistoryDay[];
}
