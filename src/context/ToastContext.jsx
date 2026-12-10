import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../lib/utils.js';

const ToastContext = createContext(null);
const ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info };
const COLORS = { success: 'text-mint-400', error: 'text-rose-400', info: 'text-brand-400' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);

  const dismiss = useCallback((tid) => setToasts((t) => t.filter((x) => x.id !== tid)), []);
  const push = useCallback((type, message, ms = 4500) => {
    const tid = ++id.current;
    setToasts((t) => [...t.slice(-3), { id: tid, type, message }]);
    setTimeout(() => dismiss(tid), ms);
  }, [dismiss]);

  const toast = useMemo(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m, 7000), info: (m) => push('info', m) }),
    [push]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-xl border border-white/10 bg-ink-800/95 p-3.5 shadow-soft backdrop-blur">
              <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', COLORS[t.type])} />
              <p className="flex-1 text-sm text-zinc-200">{t.message}</p>
              <button onClick={() => dismiss(t.id)} className="text-zinc-500 hover:text-zinc-200" aria-label="Yopish"><X className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
