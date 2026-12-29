import type {BackupPayload, HistoryDay, Movement, RemisState, ThemeMode} from '../types';

export const STORAGE_KEYS = {
  STATE: 'remis_control_state_v1',
  HISTORY: 'remis_control_history_v1',
  THEME: 'remis_control_theme_v1',
} as const;

export const DEFAULT_STATE: RemisState = {
  incomes: [],
  expenses: [],
  percentage: 30,
  deductExpensesFromRender: true,
};

export function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function formatMoney(value: number): string {
  const num = Math.round(Number(value) || 0);
  const sign = num < 0 ? '- ' : '';
  return `${sign}$ ${Math.abs(num).toLocaleString('es-AR')}`;
}

export function getCurrentTime(): string {
  return new Date().toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function getLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function getShortHistoryDate(date: Date = new Date()): string {
  return date.toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface DayTotals {
  totalIncome: number;
  cashIncome: number;
  transferIncome: number;
  totalExpense: number;
  totalNet: number;
  myMoney: number;
  toRender: number;
}

export function calculateDayTotals(
  incomes: Movement[],
  expenses: Movement[],
  percentage: number,
  deductExpensesFromRender = true,
): DayTotals {
  let totalIncome = 0;
  let cashIncome = 0;
  let transferIncome = 0;

  for (const item of incomes) {
    const amount = Number(item.amount) || 0;
    totalIncome += amount;
    if (item.method === 'transferencia') {
      transferIncome += amount;
    } else {
      cashIncome += amount;
    }
  }

  const totalExpense = expenses.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
  const totalNet = totalIncome - totalExpense;
  const pct = clampPercentage(Number(percentage) || 0);
  const myMoney = totalIncome * (pct / 100);
  const toRender = deductExpensesFromRender
    ? totalIncome - totalExpense - myMoney
    : totalIncome - myMoney;

  return {
    totalIncome,
    cashIncome,
    transferIncome,
    totalExpense,
    totalNet,
    myMoney,
    toRender,
  };
}

function sanitizeMovements(raw: unknown): Movement[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      amount: Math.max(0, Number(item.amount) || 0),
      note: typeof item.note === 'string' ? item.note : '',
      time: typeof item.time === 'string' ? item.time : '--:--',
      method: (item.method === 'transferencia' ? 'transferencia' : 'efectivo') as 'efectivo' | 'transferencia',
    }))
    .filter((item) => item.amount > 0);
}

export function sanitizeState(raw: unknown): RemisState {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_STATE};
  const obj = raw as Record<string, unknown>;
  return {
    incomes: sanitizeMovements(obj.incomes),
    expenses: sanitizeMovements(obj.expenses),
    percentage:
      obj.percentage === undefined ? DEFAULT_STATE.percentage : clampPercentage(Number(obj.percentage)),
    deductExpensesFromRender:
      typeof obj.deductExpensesFromRender === 'boolean'
        ? obj.deductExpensesFromRender
        : DEFAULT_STATE.deductExpensesFromRender,
  };
}

export function sanitizeHistory(raw: unknown): HistoryDay[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const totalIncome = Number(item.totalIncome) || 0;
      const totalExpense = Number(item.totalExpense) || 0;
      const percentage = clampPercentage(Number(item.percentage) || 0);
      const myMoney = Number(item.myMoney);
      const totalNet = Number(item.totalNet);
      const incomes = Array.isArray(item.incomes) ? sanitizeMovements(item.incomes) : undefined;
      const expenses = Array.isArray(item.expenses) ? sanitizeMovements(item.expenses) : undefined;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : createId(),
        date: typeof item.date === 'string' && item.date ? item.date : 'Jornada cerrada',
        isoDate: typeof item.isoDate === 'string' ? item.isoDate : undefined,
        totalIncome,
        totalExpense,
        totalNet: Number.isFinite(totalNet) ? totalNet : totalIncome - totalExpense,
        percentage,
        myMoney: Number.isFinite(myMoney) ? myMoney : totalIncome * (percentage / 100),
        toRender: Number.isFinite(Number(item.toRender)) ? Number(item.toRender) : undefined,
        incomes,
        expenses,
      };
    });
}

export function loadState(): RemisState {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.STATE);
    if (!saved) return {...DEFAULT_STATE};
    return sanitizeState(JSON.parse(saved));
  } catch {
    return {...DEFAULT_STATE};
  }
}

export function saveState(state: RemisState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadHistory(): HistoryDay[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!saved) return [];
    return sanitizeHistory(JSON.parse(saved));
  } catch {
    return [];
  }
}

export function saveHistory(history: HistoryDay[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage errors silently
  }
}

export interface SummarySource {
  dateLabel: string;
  fileStamp?: string;
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
  percentage: number;
  myMoney: number;
  toRender?: number;
  incomes?: Movement[];
  expenses?: Movement[];
}

export function buildSummaryText(params: {
  dateLabel: string;
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
  percentage: number;
  myMoney: number;
  toRender?: number;
  tripsCount?: number;
  expensesCount?: number;
}): string {
  const lines = [
    `Remis App · ${params.dateLabel}`,
    `Generado: ${formatMoney(params.totalIncome)}${
      typeof params.tripsCount === 'number'
        ? ` (${params.tripsCount} ${params.tripsCount === 1 ? 'viaje' : 'viajes'})`
        : ''
    }`,
    `Pagado: ${formatMoney(params.totalExpense)}${
      typeof params.expensesCount === 'number'
        ? ` (${params.expensesCount} ${params.expensesCount === 1 ? 'gasto' : 'gastos'})`
        : ''
    }`,
    `Neto final: ${formatMoney(params.totalNet)}`,
    `Tu parte (${params.percentage}%): ${formatMoney(params.myMoney)}`,
  ];

  if (typeof params.toRender === 'number') {
    lines.push(`A rendir: ${formatMoney(params.toRender)}`);
  }

  return lines.join('\n');
}

export function buildDetailedNotepadText(source: SummarySource): string {
  const sep = '================================';
  const sub = '--------------------------------';
  const incomes = source.incomes ?? [];
  const expenses = source.expenses ?? [];
  const hasDetailLists = source.incomes !== undefined || source.expenses !== undefined;

  let cashTotal = 0;
  let transferTotal = 0;
  for (const item of incomes) {
    if (item.method === 'transferencia') {
      transferTotal += Number(item.amount) || 0;
    } else {
      cashTotal += Number(item.amount) || 0;
    }
  }

  const lines: string[] = [
    sep,
    'REMIS APP - BLOC DE NOTAS',
    `Fecha: ${source.dateLabel}`,
    sep,
    '',
    'RESUMEN GENERAL',
    sub,
    `Generado total:        ${formatMoney(source.totalIncome)}`,
  ];

  if (incomes.length > 0) {
    lines.push(`  - En efectivo:       ${formatMoney(cashTotal)}`);
    lines.push(`  - Por transferencia: ${formatMoney(transferTotal)}`);
  }

  lines.push(`Egresos / Gastos:      ${formatMoney(source.totalExpense)}`);
  lines.push(`Neto final:            ${formatMoney(source.totalNet)}`);
  lines.push(`Tu parte (${source.percentage}%):       ${formatMoney(source.myMoney)}`);

  if (typeof source.toRender === 'number') {
    lines.push(`A rendir:              ${formatMoney(source.toRender)}`);
  }

  lines.push('');
  lines.push(`INGRESOS (${incomes.length} ${incomes.length === 1 ? 'viaje' : 'viajes'})`);
  lines.push(sub);

  if (!hasDetailLists) {
    lines.push('Sin detalle individual guardado para esta jornada.');
  } else if (incomes.length === 0) {
    lines.push('No se registraron ingresos.');
  } else {
    incomes.forEach((item, index) => {
      const note = item.note || 'Pago de remis';
      const methodLabel = item.method === 'transferencia' ? 'Transferencia' : 'Efectivo';
      lines.push(
        `${index + 1}. [${item.time}] ${formatMoney(item.amount)} - ${note} (${methodLabel})`,
      );
    });
    lines.push(`Subtotal ingresos: ${formatMoney(source.totalIncome)}`);
  }

  lines.push('');
  lines.push(`EGRESOS / GASTOS (${expenses.length} ${expenses.length === 1 ? 'gasto' : 'gastos'})`);
  lines.push(sub);

  if (!hasDetailLists) {
    lines.push('Sin detalle individual guardado para esta jornada.');
  } else if (expenses.length === 0) {
    lines.push('No se registraron gastos.');
  } else {
    expenses.forEach((item, index) => {
      const note = item.note || 'Gasto';
      lines.push(`${index + 1}. [${item.time}] ${formatMoney(item.amount)} - ${note}`);
    });

    const grouped = new Map<string, number>();
    for (const item of expenses) {
      const key = (item.note || 'Gasto').trim();
      grouped.set(key, (grouped.get(key) ?? 0) + (Number(item.amount) || 0));
    }
    if (grouped.size > 0 && grouped.size < expenses.length) {
      lines.push('');
      lines.push('Gastos agrupados por concepto:');
      for (const [label, amount] of grouped.entries()) {
        lines.push(`  * ${label}: ${formatMoney(amount)}`);
      }
    }

    lines.push(`Subtotal gastos: ${formatMoney(source.totalExpense)}`);
  }

  lines.push('');
  lines.push(sep);
  const generatedAt = new Date().toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  lines.push(`Generado el ${generatedAt}`);
  lines.push(sep);

  return lines.join('\n');
}

export function downloadTextNote(content: string, fileName: string): void {
  const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(state: RemisState, history: HistoryDay[]): void {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    state,
    history,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `remis-control-respaldo-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(text: string): {state: RemisState; history: HistoryDay[]} | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!('state' in parsed) && !('history' in parsed)) return null;
    return {
      state: sanitizeState(parsed.state),
      history: sanitizeHistory(parsed.history),
    };
  } catch {
    return null;
  }
}
