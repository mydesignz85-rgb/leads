import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/leadping';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-gutter-lg right-gutter-lg z-40 flex flex-col gap-gutter-sm max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-light-surface-container-lowest border-light-primary/50 text-light-on-surface'
            : toast.tone === 'warning'
              ? 'bg-light-secondary-container border-light-secondary/40 text-light-on-secondary-container'
              : toast.tone === 'error'
                ? 'bg-light-error-container border-light-error/40 text-light-on-error-container'
                : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning' || toast.tone === 'error'
              ? AlertCircle
              : Info;

        const iconColor =
          toast.tone === 'success'
            ? 'text-light-primary'
            : toast.tone === 'warning'
              ? 'text-light-secondary'
              : toast.tone === 'error'
                ? 'text-light-error'
                : 'text-light-on-surface-variant';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto border rounded px-gutter-md py-gutter-sm flex items-start gap-gutter-sm shadow-sm animate-toast-in ${toneClasses}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="font-label text-label-md leading-snug">{toast.title}</p>
              {toast.detail && (
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 break-words">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 text-current opacity-60 hover:opacity-100 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
