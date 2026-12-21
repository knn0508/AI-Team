import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  titleAz: string;
  descriptionAz?: string;
  tone: ToastTone;
}

export interface ToastContextValue {
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'border-[#BBF7D0] bg-white text-[#14204A]',
  error: 'border-[#FFC2B5] bg-[#FFF8F6] text-[#14204A]',
  info: 'border-[#C8D4FF] bg-white text-[#14204A]',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success') return <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />;
  if (tone === 'error') return <AlertCircle className="h-5 w-5 shrink-0 text-[#E0482C]" />;
  return <Info className="h-5 w-5 shrink-0 text-[#2845BA]" />;
}

export function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'eq-toast-item pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-4 shadow-lg',
        TONE_STYLES[toast.tone],
      ].join(' ')}
    >
      <ToastIcon tone={toast.tone} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{toast.titleAz}</p>
        {toast.descriptionAz && (
          <p className="mt-0.5 text-xs text-[#526080]">{toast.descriptionAz}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Bildirişi bağla"
        className="eq-pressable inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6A7899] hover:bg-[#EEF2FA]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ pushToast, dismissToast }), [pushToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-label="Sistem bildirişləri"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast yalnız ToastProvider daxilində istifadə oluna bilər.');
  }
  return ctx;
}
