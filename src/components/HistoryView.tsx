import {ChevronDown, Share2, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import {formatMoney} from '../lib/storage';
import type {HistoryDay} from '../types';

type PeriodFilter = 'all' | '7d' | 'month';

interface HistoryViewProps {
  history: HistoryDay[];
  onDeleteDay: (id: string) => void;
  onClearAll: () => void;
  onShareDay: (day: HistoryDay) => void;
}

export function HistoryView({
  history,
  onDeleteDay,
  onClearAll,
  onShareDay,
}: HistoryViewProps) {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (period === 'all') return history;
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    return history.filter((day) => {
      if (!day.isoDate) return true;
      const d = new Date(day.isoDate);
      if (Number.isNaN(d.getTime())) return true;
      if (period === '7d') return now - d.getTime() <= sevenDaysMs;
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
  }, [history, period]);

  const summary = useMemo(() => {
    const totalIncome = filtered.reduce((acc, d) => acc + d.totalIncome, 0);
    const totalExpense = filtered.reduce((acc, d) => acc + d.totalExpense, 0);
    const totalMyMoney = filtered.reduce((acc, d) => acc + d.myMoney, 0);
    const avgMyMoney = filtered.length > 0 ? totalMyMoney / filtered.length : 0;
    return {totalIncome, totalExpense, totalMyMoney, avgMyMoney};
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Historial de Días Cerrados
        </h2>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[40px] rounded-lg px-2 text-xs font-semibold text-rose-600 transition hover:underline dark:text-rose-400"
          >
            Borrar todo
          </button>
        )}
      </div>

      {history.length > 0 && (
        <>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {[
              {id: 'all' as const, label: 'Todos'},
              {id: '7d' as const, label: '7 días'},
              {id: 'month' as const, label: 'Este mes'},
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                  period === item.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <section className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tu parte acumulada</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(summary.totalMyMoney)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total generado</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatMoney(summary.totalIncome)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total gastado</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {formatMoney(summary.totalExpense)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Promedio por día</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-sky-600 dark:text-sky-400">
                {formatMoney(summary.avgMyMoney)}
              </p>
            </div>
          </section>
        </>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
          {history.length === 0 ? (
            <>
              Todavía no hay días cerrados.
              <br />
              Al tocar &ldquo;Cerrar Día / Nuevo Día&rdquo;, el resumen aparecerá acá.
            </>
          ) : (
            'No hay jornadas cerradas en este período.'
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((day) => {
            const isExpanded = expandedId === day.id;
            const hasDetails =
              (day.incomes && day.incomes.length > 0) ||
              (day.expenses && day.expenses.length > 0);
            const shareDay = () => {
              onShareDay(day);
            };

            return (
              <article
                key={day.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 transition dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium capitalize text-slate-500 dark:text-slate-400">
                      {day.date}
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{day.percentage}%</span>
                    </p>
                    <p className="mt-1 text-xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatMoney(day.myMoney)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Tu parte del día</p>
                  </div>

                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={shareDay}
                      aria-label="Compartir resumen del día"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDay(day.id)}
                      aria-label="Eliminar día del historial"
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Generado</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoney(day.totalIncome)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Pagado</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      {formatMoney(day.totalExpense)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Neto</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                      {formatMoney(day.totalNet)}
                    </p>
                  </div>
                </div>

                {typeof day.toRender === 'number' && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    A rendir:{' '}
                    <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatMoney(day.toRender)}
                    </span>
                  </p>
                )}

                {hasDetails && (
                  <div className="mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : day.id)}
                      className="flex min-h-[40px] w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      <span>
                        {isExpanded ? 'Ocultar detalle' : 'Ver detalle de viajes y gastos'}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="mt-2 grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Ingresos ({day.incomes?.length ?? 0})
                          </p>
                          <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                            {(day.incomes ?? []).map((m) => (
                              <li key={m.id} className="flex justify-between gap-2 py-1.5">
                                <span className="truncate text-slate-600 dark:text-slate-300">
                                  {m.note || 'Pago de remis'} · {m.time}
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                  {formatMoney(m.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                            Egresos ({day.expenses?.length ?? 0})
                          </p>
                          <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                            {(day.expenses ?? []).map((m) => (
                              <li key={m.id} className="flex justify-between gap-2 py-1.5">
                                <span className="truncate text-slate-600 dark:text-slate-300">
                                  {m.note || 'Gasto'} · {m.time}
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                                  {formatMoney(m.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
