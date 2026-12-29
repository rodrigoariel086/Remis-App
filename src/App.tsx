import {Calculator, Clock, Moon, Settings, Sun, WifiOff} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ConfirmModal} from './components/ConfirmModal';
import {EditMovementModal} from './components/EditMovementModal';
import {HistoryView} from './components/HistoryView';
import {JornadaView} from './components/JornadaView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SettingsView} from './components/SettingsView';
import {ShareSummaryModal} from './components/ShareSummaryModal';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  calculateDayTotals,
  clampPercentage,
  createId,
  downloadTextNote,
  exportBackupJson,
  getCurrentTime,
  getLongDate,
  getShortHistoryDate,
  loadHistory,
  loadState,
  loadTheme,
  parseBackupJson,
  saveHistory,
  saveState,
  saveTheme,
  type SummarySource,
} from './lib/storage';
import type {HistoryDay, Movement, PaymentMethod, RemisState, TabId, ThemeMode} from './types';

interface ModalConfig {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [state, setState] = useState<RemisState>(() => loadState());
  const [history, setHistory] = useState<HistoryDay[]>(() => loadHistory());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalConfig | null>(null);
  const [editing, setEditing] = useState<{
    kind: 'income' | 'expense';
    movement: Movement;
  } | null>(null);
  const [shareSource, setShareSource] = useState<SummarySource | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const isOnline = useOnlineStatus();
  const todayLabel = useMemo(() => getLongDate(), []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0f172a' : '#ffffff');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2000);
  }, []);

  const handleCopySummary = useCallback(
    async (text: string, mode: 'detailed' | 'short') => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(mode === 'detailed' ? 'Bloc de notas copiado' : 'Resumen copiado');
      } catch {
        showToast('No se pudo copiar el texto');
      }
    },
    [showToast],
  );

  const handleDownloadNote = useCallback(
    (text: string, fileName: string) => {
      downloadTextNote(text, fileName);
      showToast('Bloc de notas descargado');
    },
    [showToast],
  );

  const handleShareText = useCallback(
    async (text: string, mode: 'detailed' | 'short', fileName: string) => {
      if (typeof navigator !== 'undefined' && navigator.share) {
        if (mode === 'detailed' && typeof File !== 'undefined') {
          try {
            const file = new File([text], fileName, {type: 'text/plain;charset=utf-8'});
            if (navigator.canShare && navigator.canShare({files: [file]})) {
              await navigator.share({
                title: 'Bloc de notas · Remis App',
                files: [file],
              });
              return;
            }
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
              return;
            }
          }
        }
        try {
          await navigator.share({
            title: mode === 'detailed' ? 'Bloc de notas · Remis App' : 'Resumen Remis App',
            text,
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
        }
      }
      await handleCopySummary(text, mode);
    },
    [handleCopySummary],
  );

  const handleAddIncome = useCallback(
    (amount: number, note: string, method: PaymentMethod) => {
      setState((prev) => ({
        ...prev,
        incomes: [
          ...prev.incomes,
          {
            id: createId(),
            amount,
            note,
            time: getCurrentTime(),
            method,
          },
        ],
      }));
      showToast('Ingreso sumado');
    },
    [showToast],
  );

  const handleAddExpense = useCallback(
    (amount: number, note: string) => {
      setState((prev) => ({
        ...prev,
        expenses: [
          ...prev.expenses,
          {
            id: createId(),
            amount,
            note,
            time: getCurrentTime(),
          },
        ],
      }));
      showToast('Egreso registrado');
    },
    [showToast],
  );

  const handleDeleteIncome = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        incomes: prev.incomes.filter((item) => item.id !== id),
      }));
      showToast('Ingreso eliminado');
    },
    [showToast],
  );

  const handleDeleteExpense = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((item) => item.id !== id),
      }));
      showToast('Egreso eliminado');
    },
    [showToast],
  );

  const handleSaveEdited = useCallback(
    (updated: Movement) => {
      if (!editing) return;
      if (editing.kind === 'income') {
        setState((prev) => ({
          ...prev,
          incomes: prev.incomes.map((item) => (item.id === updated.id ? updated : item)),
        }));
      } else {
        setState((prev) => ({
          ...prev,
          expenses: prev.expenses.map((item) => (item.id === updated.id ? updated : item)),
        }));
      }
      setEditing(null);
      showToast('Movimiento actualizado');
    },
    [editing, showToast],
  );

  const handleChangePercentage = useCallback((pct: number) => {
    setState((prev) => ({
      ...prev,
      percentage: clampPercentage(pct),
    }));
  }, []);

  const handleToggleDeductExpenses = useCallback(
    (value: boolean) => {
      setState((prev) => ({
        ...prev,
        deductExpensesFromRender: value,
      }));
      showToast('Ajuste guardado');
    },
    [showToast],
  );

  const handleCloseDayRequest = useCallback(() => {
    if (state.incomes.length === 0 && state.expenses.length === 0) {
      showToast('No hay movimientos para cerrar');
      return;
    }

    setModal({
      title: '¿Cerrar el día actual?',
      description:
        'Se guardará el resumen y el detalle de viajes en el Historial y se limpiarán los movimientos de hoy para arrancar una nueva jornada.',
      confirmLabel: 'Cerrar día',
      onConfirm: () => {
        const totals = calculateDayTotals(
          state.incomes,
          state.expenses,
          state.percentage,
          state.deductExpensesFromRender,
        );
        const now = new Date();
        const entry: HistoryDay = {
          id: createId(),
          date: getShortHistoryDate(now),
          isoDate: now.toISOString(),
          totalIncome: totals.totalIncome,
          totalExpense: totals.totalExpense,
          totalNet: totals.totalNet,
          percentage: state.percentage,
          myMoney: totals.myMoney,
          toRender: totals.toRender,
          incomes: state.incomes,
          expenses: state.expenses,
        };
        setHistory((prev) => [entry, ...prev]);
        setState((prev) => ({
          ...prev,
          incomes: [],
          expenses: [],
        }));
        setModal(null);
        showToast('Día cerrado y guardado');
      },
    });
  }, [state, showToast]);

  const handleShareCurrentDay = useCallback(() => {
    const totals = calculateDayTotals(
      state.incomes,
      state.expenses,
      state.percentage,
      state.deductExpensesFromRender,
    );
    setShareSource({
      dateLabel: todayLabel,
      fileStamp: new Date().toISOString().slice(0, 10),
      totalIncome: totals.totalIncome,
      totalExpense: totals.totalExpense,
      totalNet: totals.totalNet,
      percentage: state.percentage,
      myMoney: totals.myMoney,
      toRender: totals.toRender,
      incomes: state.incomes,
      expenses: state.expenses,
    });
  }, [state, todayLabel]);

  const handleShareHistoryDay = useCallback((day: HistoryDay) => {
    const stamp = day.isoDate ? day.isoDate.slice(0, 10) : undefined;
    setShareSource({
      dateLabel: day.date,
      fileStamp: stamp,
      totalIncome: day.totalIncome,
      totalExpense: day.totalExpense,
      totalNet: day.totalNet,
      percentage: day.percentage,
      myMoney: day.myMoney,
      toRender: day.toRender,
      incomes: day.incomes,
      expenses: day.expenses,
    });
  }, []);

  const handleDeleteHistoryDay = useCallback(
    (id: string) => {
      setModal({
        title: '¿Eliminar este día?',
        description: 'Se quitará únicamente esta jornada del historial y no se puede deshacer.',
        confirmLabel: 'Eliminar',
        destructive: true,
        onConfirm: () => {
          setHistory((prev) => prev.filter((day) => day.id !== id));
          setModal(null);
          showToast('Día eliminado');
        },
      });
    },
    [showToast],
  );

  const handleClearHistory = useCallback(() => {
    setModal({
      title: '¿Borrar todo el historial?',
      description: 'Esta acción eliminará todos los días guardados y no se puede deshacer.',
      confirmLabel: 'Borrar todo',
      destructive: true,
      onConfirm: () => {
        setHistory([]);
        setModal(null);
        showToast('Historial borrado');
      },
    });
  }, [showToast]);

  const handleExportBackup = useCallback(() => {
    exportBackupJson(state, history);
    showToast('Respaldo descargado');
  }, [state, history, showToast]);

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parseBackupJson(text);
        if (!parsed) {
          showToast('El archivo no es un respaldo válido');
          return;
        }
        setModal({
          title: '¿Restaurar respaldo?',
          description: `Se reemplazarán los datos actuales por ${parsed.history.length} ${
            parsed.history.length === 1 ? 'día cerrado' : 'días cerrados'
          } y la jornada guardada en el archivo.`,
          confirmLabel: 'Restaurar',
          onConfirm: () => {
            setState(parsed.state);
            setHistory(parsed.history);
            setModal(null);
            showToast('Respaldo restaurado');
          },
        });
      } catch {
        showToast('Error al leer el archivo');
      }
    },
    [showToast],
  );

  const navItems: {id: TabId; label: string; icon: typeof Calculator}[] = [
    {id: 'today', label: 'Jornada', icon: Calculator},
    {id: 'history', label: 'Historial', icon: Clock},
    {id: 'settings', label: 'Ajustes', icon: Settings},
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100">
      {/* Barra Superior */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white sm:text-lg"
          >
            Remis App
          </button>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-6 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-5 sm:px-6 lg:pb-12 lg:pt-6">
        {!isOnline && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Sin conexión. Seguís operando normal con los datos guardados en el dispositivo.</span>
          </div>
        )}

        {activeTab === 'today' && (
          <div className="space-y-4">
            <p className="text-sm font-medium capitalize text-slate-500 dark:text-slate-400">
              {todayLabel}
            </p>
            <JornadaView
              state={state}
              onAddIncome={handleAddIncome}
              onAddExpense={handleAddExpense}
              onEditMovement={(kind, movement) => setEditing({kind, movement})}
              onDeleteIncome={handleDeleteIncome}
              onDeleteExpense={handleDeleteExpense}
              onChangePercentage={handleChangePercentage}
              onCloseDay={handleCloseDayRequest}
              onShareSummary={handleShareCurrentDay}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onDeleteDay={handleDeleteHistoryDay}
            onClearAll={handleClearHistory}
            onShareDay={handleShareHistoryDay}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            state={state}
            historyCount={history.length}
            theme={theme}
            onChangePercentage={handleChangePercentage}
            onToggleDeductExpenses={handleToggleDeductExpenses}
            onChangeTheme={setTheme}
            onExportBackup={handleExportBackup}
            onImportFile={(file) => {
              void handleImportFile(file);
            }}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>

      {/* Navegación Inferior Móvil */}
      <nav
        aria-label="Navegación inferior"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="grid h-16 grid-cols-3 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] transition active:scale-95 ${
                  isActive
                    ? 'font-bold text-emerald-700 dark:text-emerald-400'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modales */}
      <ConfirmModal
        open={Boolean(modal)}
        title={modal?.title ?? ''}
        description={modal?.description ?? ''}
        confirmLabel={modal?.confirmLabel}
        destructive={modal?.destructive}
        onConfirm={() => modal?.onConfirm()}
        onCancel={() => setModal(null)}
      />

      <EditMovementModal
        open={Boolean(editing)}
        kind={editing?.kind ?? 'income'}
        movement={editing?.movement ?? null}
        onSave={handleSaveEdited}
        onClose={() => setEditing(null)}
      />

      <ShareSummaryModal
        open={Boolean(shareSource)}
        source={shareSource}
        onClose={() => setShareSource(null)}
        onShare={(text, mode, fileName) => {
          void handleShareText(text, mode, fileName);
        }}
        onCopy={(text, mode) => {
          void handleCopySummary(text, mode);
        }}
        onDownloadTxt={handleDownloadNote}
      />

      {/* Aviso breve (Toast) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-panel-in fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
