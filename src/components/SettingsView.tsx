import {Download, Moon, Sun, Upload} from 'lucide-react';
import {useRef} from 'react';
import type {RemisState, ThemeMode} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

const PCT_PRESETS = [25, 30, 35, 40, 50];

interface SettingsViewProps {
  state: RemisState;
  historyCount: number;
  theme: ThemeMode;
  onChangePercentage: (pct: number) => void;
  onToggleDeductExpenses: (value: boolean) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onExportBackup: () => void;
  onImportFile: (file: File) => void;
  onClearHistory: () => void;
}

export function SettingsView({
  state,
  historyCount,
  theme,
  onChangePercentage,
  onToggleDeductExpenses,
  onChangeTheme,
  onExportBackup,
  onImportFile,
  onClearHistory,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Ajustes</h2>

      {/* Porcentaje */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Mi Porcentaje de Jornada (%)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Se calcula siempre sobre el total de Ingresos y se guarda automáticamente en tu
            teléfono.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-28 shrink-0">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="1"
              aria-label="Porcentaje de ganancia"
              value={state.percentage}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onChangePercentage(Number.isFinite(val) ? val : 0);
              }}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 pl-3 pr-8 text-center text-lg font-bold tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
              %
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PCT_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => onChangePercentage(pct)}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold tabular-nums transition ${
                  state.percentage === pct
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Rendición */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Cálculo de &ldquo;A rendir&rdquo;
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Elegí si los gastos diarios (nafta, GNC, peaje) salen de la recaudación de la caja.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-slate-100 p-1 sm:grid-cols-2 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onToggleDeductExpenses(true)}
            className={`min-h-[42px] rounded-lg px-3 py-2 text-xs font-semibold transition ${
              state.deductExpensesFromRender
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Descontar egresos de la caja
          </button>
          <button
            type="button"
            onClick={() => onToggleDeductExpenses(false)}
            className={`min-h-[42px] rounded-lg px-3 py-2 text-xs font-semibold transition ${
              !state.deductExpensesFromRender
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            No descontar egresos
          </button>
        </div>
      </section>

      {/* Apariencia */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Apariencia</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            El modo oscuro descansa la vista en turnos nocturnos.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              theme === 'light'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>Claro</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              theme === 'dark'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>Oscuro</span>
          </button>
        </div>
      </section>

      {/* Instalar App */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Aplicación en tu teléfono
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Funciona sin conexión una vez abierta. Podés instalarla en la pantalla de inicio para
            usarla como una app nativa.
          </p>
        </div>
        <PWAInstallButton variant="full" />
      </section>

      {/* Respaldo */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Respaldo de datos locales
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Todo se guarda en este dispositivo ({historyCount}{' '}
            {historyCount === 1 ? 'día cerrado' : 'días cerrados'}). Exportá una copia para no
            perder tus registros al cambiar de teléfono.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            <span>Exportar respaldo</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Upload className="h-4 w-4" />
            <span>Importar respaldo</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {historyCount > 0 && (
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClearHistory}
              className="min-h-[40px] text-xs font-semibold text-rose-600 transition hover:underline dark:text-rose-400"
            >
              Borrar todo el historial ({historyCount})
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
