import {Copy, Download, FileText, Share2, X} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  buildDetailedNotepadText,
  buildSummaryText,
  type SummarySource,
} from '../lib/storage';

type FormatMode = 'detailed' | 'short';

interface ShareSummaryModalProps {
  open: boolean;
  source: SummarySource | null;
  onClose: () => void;
  onShare: (text: string, mode: FormatMode, fileName: string) => void;
  onCopy: (text: string, mode: FormatMode) => void;
  onDownloadTxt: (text: string, fileName: string) => void;
}

function buildSafeFileName(dateLabel: string, fileStamp?: string): string {
  const stamp =
    fileStamp ||
    dateLabel
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    new Date().toISOString().slice(0, 10);
  return `remis-app-${stamp}.txt`;
}

export function ShareSummaryModal({
  open,
  source,
  onClose,
  onShare,
  onCopy,
  onDownloadTxt,
}: ShareSummaryModalProps) {
  const [mode, setMode] = useState<FormatMode>('detailed');

  useEffect(() => {
    if (open) {
      setMode('detailed');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const content = useMemo(() => {
    if (!source) return '';
    if (mode === 'short') {
      return buildSummaryText({
        dateLabel: source.dateLabel,
        totalIncome: source.totalIncome,
        totalExpense: source.totalExpense,
        totalNet: source.totalNet,
        percentage: source.percentage,
        myMoney: source.myMoney,
        toRender: source.toRender,
        tripsCount: source.incomes?.length,
        expensesCount: source.expenses?.length,
      });
    }
    return buildDetailedNotepadText(source);
  }, [source, mode]);

  const fileName = useMemo(
    () => (source ? buildSafeFileName(source.dateLabel, source.fileStamp) : 'remis-app.txt'),
    [source],
  );

  if (!open || !source) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-panel-in flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl border border-slate-200 bg-white p-5 pb-safe shadow-2xl sm:rounded-2xl sm:pb-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mb-2 h-1.5 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />

        <div className="flex shrink-0 items-start justify-between gap-3">
          <div>
            <h3
              id="share-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Compartir resumen
            </h3>
            <p className="mt-0.5 text-xs capitalize text-slate-500 dark:text-slate-400">
              {source.dateLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de formato */}
        <div className="mt-4 grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('detailed')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              mode === 'detailed'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">Bloc de notas</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('short')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              mode === 'short'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">Resumen corto</span>
          </button>
        </div>

        {/* Vista previa del texto */}
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-800 select-text dark:text-slate-200">
            {content}
          </pre>
        </div>

        {/* Acciones */}
        <div className="mt-4 grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onDownloadTxt(content, fileName)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white transition hover:bg-emerald-500 active:scale-[0.98] whitespace-nowrap"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Descargar .txt</span>
          </button>
          <button
            type="button"
            onClick={() => onShare(content, mode, fileName)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Compartir</span>
          </button>
          <button
            type="button"
            onClick={() => onCopy(content, mode)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Copy className="h-4 w-4 shrink-0" />
            <span>Copiar texto</span>
          </button>
        </div>
      </div>
    </div>
  );
}
