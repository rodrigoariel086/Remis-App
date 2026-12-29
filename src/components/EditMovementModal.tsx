import {X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {Movement, PaymentMethod} from '../types';

interface EditMovementModalProps {
  open: boolean;
  kind: 'income' | 'expense';
  movement: Movement | null;
  onSave: (updated: Movement) => void;
  onClose: () => void;
}

export function EditMovementModal({
  open,
  kind,
  movement,
  onSave,
  onClose,
}: EditMovementModalProps) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');

  useEffect(() => {
    if (open && movement) {
      setAmount(String(movement.amount));
      setNote(movement.note);
      setMethod(movement.method === 'transferencia' ? 'transferencia' : 'efectivo');
    }
  }, [open, movement]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !movement) return null;

  const isIncome = kind === 'income';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onSave({
      ...movement,
      amount: parsed,
      note: note.trim(),
      method: isIncome ? method : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="animate-panel-in w-full max-w-md space-y-4 rounded-t-3xl border border-slate-200 bg-white p-5 pb-safe shadow-2xl sm:rounded-2xl sm:pb-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="flex items-center justify-between">
          <h3
            id="edit-modal-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            {isIncome ? 'Editar ingreso' : 'Editar egreso'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="edit-amount"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Monto ($)
            </label>
            <input
              id="edit-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-lg font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="edit-note"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Nota
            </label>
            <input
              id="edit-note"
              type="text"
              placeholder={isIncome ? 'Pago de remis' : 'Ej: Nafta, peaje'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {isIncome && (
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Medio de pago
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setMethod('efectivo')}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold transition ${
                    method === 'efectivo'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Efectivo
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('transferencia')}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold transition ${
                    method === 'transferencia'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Transferencia
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={`flex-1 min-h-[46px] rounded-xl px-4 text-sm font-semibold text-white transition active:scale-[0.98] ${
              isIncome
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}
