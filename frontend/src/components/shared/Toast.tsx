import { useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { ToastContext, type ToastInput, type ToastTone } from './toastContext';

interface ToastItem extends ToastInput {
  id: number;
}

const TONE_STYLES: Record<ToastTone, { border: string; icon: typeof Info; iconClass: string }> = {
  info: {
    border: 'border-cyan/40',
    icon: Info,
    iconClass: 'text-cyan',
  },
  success: {
    border: 'border-success-green/40',
    icon: CheckCircle2,
    iconClass: 'text-success-green',
  },
  warning: {
    border: 'border-warning-amber/40',
    icon: AlertTriangle,
    iconClass: 'text-warning-amber',
  },
  error: {
    border: 'border-critical-red/40',
    icon: AlertCircle,
    iconClass: 'text-critical-red',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((input: ToastInput) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { ...input, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const style = TONE_STYLES[t.tone || 'info'];
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border ${style.border} bg-panel-elevated px-3.5 py-3 shadow-lg`}
            >
              <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${style.iconClass}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-text-primary">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-xs text-text-secondary">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-text-muted hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

