import {Check, Pencil, Plus, Share2, Trash2, Wallet} from 'lucide-react';
import {useMemo, useState} from 'react';
import {calculateDayTotals, formatMoney} from '../lib/storage';
import type {Movement, PaymentMethod, RemisState} from '../types';

const EXPENSE_PRESETS = ['Nafta', 'GNC', 'Peaje', 'Lavado'];

interface JornadaViewProps {
  state: RemisState;
  onAddIncome: (amount: number, note: string, method: PaymentMethod) => void;
  onAddExpense: (amount: number, note: string) => void;
  onEditMovement: (kind: 'income' | 'expense', movement: Movement) => void;
  onDeleteIncome: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onChangePercentage: (pct: number) => void;
  onCloseDay: () => void;
  onShareSummary: () => void;
}

export function JornadaView({
  state,
  onAddIncome,
  onAddExpense,
  onEditMovement,
  onDeleteIncome,
  onDeleteExpense,
  onChangePercentage,
  onCloseDay,
  onShareSummary,
}: JornadaViewProps) {
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeNote, setIncomeNote] = useState('');
  const [incomeMethod, setIncomeMethod] = useState<PaymentMethod>('efectivo');

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');

  const totals = useMemo(
    () =>
      calculateDayTotals(
        state.incomes,
        state.expenses,
        state.percentage,
        state.deductExpensesFromRender,
      ),
    [state.incomes, state.expenses, state.percentage, state.deductExpensesFromRender],
  );

  const reversedIncomes = useMemo(() => [...state.incomes].reverse(), [state.incomes]);
  const reversedExpenses = useMemo(() => [...state.expenses].reverse(), [state.expenses]);

  const handleIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(incomeAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddIncome(val, incomeNote.trim(), incomeMethod);
    setIncomeAmount('');
    setIncomeNote('');
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(expenseAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddExpense(val, expenseNote.trim());
    setExpenseAmount('');
    setExpenseNote('');
  };

  const hasMovements = state.incomes.length > 0 || state.expenses.length > 0;

  return (
    <div className="space-y-5">
      {/* Resumen Principal de la Jornada */}
      <section className="rounded-2xl bg-slate-900 p-5 text-white shadow-lg dark:bg-slate-800/90">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">
              Tu parte del día ({state.percentage}% sobre Ingresos)
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums text-emerald-400 sm:text-5xl">
              {formatMoney(totals.myMoney)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
              <span>A rendir: <strong className="font-semibold tabular-nums text-slate-200">{formatMoney(totals.toRender)}</strong></span>
              {totals.transferIncome > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Efectivo <span className="tabular-nums text-slate-300">{formatMoney(totals.cashIncome)}</span>
                    {' · '}
                    Transf. <span className="tabular-nums text-slate-300">{formatMoney(totals.transferIncome)}</span>
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Wallet className="h-6 w-6" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-700/80 pt-4">
          <div>
            <p className="text-xs text-slate-400">Generado</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-white sm:text-lg">
              {formatMoney(totals.totalIncome)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Pagado</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-rose-400 sm:text-lg">
              {formatMoney(totals.totalExpense)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Neto Final</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-sky-400 sm:text-lg">
              {formatMoney(totals.totalNet)}
            </p>
          </div>
        </div>
      </section>

      {/* Formularios y listas en 2 columnas en escritorio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        {/* Ingresos */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Ingresos (Pagos de remis)
            </h2>
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {state.incomes.length} {state.incomes.length === 1 ? 'viaje' : 'viajes'}
            </span>
          </div>

          <form onSubmit={handleIncomeSubmit} className="space-y-2.5">
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="1"
                placeholder="Monto $"
                aria-label="Monto del ingreso"
                required
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
                className="w-1/2 min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-base font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Nota (opcional)"
                aria-label="Nota del ingreso"
                value={incomeNote}
                onChange={(e) => setIncomeNote(e.target.value)}
                className="w-1/2 min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                aria-label="Sumar ingreso"
                className="flex h-[48px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500 active:scale-95"
              >
                <Plus className="h-6 w-6" strokeWidth={2.5} />
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setIncomeMethod('efectivo')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                  incomeMethod === 'efectivo'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Efectivo
              </button>
              <button
                type="button"
                onClick={() => setIncomeMethod('transferencia')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                  incomeMethod === 'transferencia'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Transferencia
              </button>
            </div>
          </form>

          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-slate-800">
            {reversedIncomes.length === 0 ? (
              <li className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Sin ingresos cargados hoy
              </li>
            ) : (
              reversedIncomes.map((item) => (
                <li
                  key={item.id}
                  className="animate-panel-in flex min-h-[56px] items-center justify-between gap-2 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatMoney(item.amount)}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.note || 'Pago de remis'}
                      <span aria-hidden="true"> · </span>
                      {item.method === 'transferencia' ? 'Transf.' : 'Efectivo'}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{item.time}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onEditMovement('income', item)}
                      aria-label="Editar ingreso"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteIncome(item.id)}
                      aria-label="Borrar ingreso"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Egresos */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-rose-700 dark:text-rose-400">
              Egresos (Gastos / Pagos)
            </h2>
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {state.expenses.length} {state.expenses.length === 1 ? 'gasto' : 'gastos'}
            </span>
          </div>

          <form onSubmit={handleExpenseSubmit} className="space-y-2.5">
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="1"
                placeholder="Monto $"
                aria-label="Monto del gasto"
                required
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                className="w-1/2 min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-base font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Ej: Nafta, peaje"
                aria-label="Concepto del gasto"
                value={expenseNote}
                onChange={(e) => setExpenseNote(e.target.value)}
                className="w-1/2 min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                aria-label="Agregar gasto"
                className="flex h-[48px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white transition hover:bg-rose-500 active:scale-95"
              >
                <Plus className="h-6 w-6" strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setExpenseNote(preset)}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition whitespace-nowrap ${
                    expenseNote === preset
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </form>

          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-slate-800">
            {reversedExpenses.length === 0 ? (
              <li className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Sin gastos cargados hoy
              </li>
            ) : (
              reversedExpenses.map((item) => (
                <li
                  key={item.id}
                  className="animate-panel-in flex min-h-[56px] items-center justify-between gap-2 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      {formatMoney(item.amount)}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.note || 'Gasto'}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{item.time}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onEditMovement('expense', item)}
                      aria-label="Editar gasto"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(item.id)}
                      aria-label="Borrar gasto"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {/* Acceso rápido al Porcentaje */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Mi Porcentaje de Jornada (%)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Se calcula siempre sobre el total de Ingresos y se guarda automáticamente.
          </p>
        </div>
        <div className="relative w-28 shrink-0">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="1"
            aria-label="Porcentaje de jornada"
            value={state.percentage}
            onChange={(e) => {
              const raw = parseFloat(e.target.value);
              onChangePercentage(Number.isFinite(raw) ? raw : 0);
            }}
            className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-slate-50 pl-3 pr-8 text-center text-lg font-bold tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
            %
          </span>
        </div>
      </section>

      {/* Acciones de cierre */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onCloseDay}
          className="flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Check className="h-4 w-4" />
          <span>Cerrar Día / Nuevo Día</span>
        </button>

        {hasMovements && (
          <button
            type="button"
            onClick={onShareSummary}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" />
            <span>Compartir resumen</span>
          </button>
        )}
      </div>
    </div>
  );
}
