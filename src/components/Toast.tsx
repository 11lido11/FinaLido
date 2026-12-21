import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  variant?: 'success' | 'info' | 'warning';
}

interface ToastContainerProps {
  toasts: readonly ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="print-hide fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const variant = toast.variant ?? 'success';
        const palette = {
          success: {
            border: 'border-[#22C55E]/35',
            icon: <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" aria-hidden="true" />,
          },
          info: {
            border: 'border-[#3B82F6]/35',
            icon: <Info className="w-4 h-4 text-[#60A5FA] shrink-0" aria-hidden="true" />,
          },
          warning: {
            border: 'border-[#F59E0B]/35',
            icon: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />,
          },
        }[variant];

        return (
          <div
            key={toast.id}
            role="status"
            className={`toast-surface pointer-events-auto animate-toast-enter flex items-center gap-3 px-4 py-3 rounded-xl bg-[#1E293B] border ${palette.border} shadow-2xl`}
          >
            {palette.icon}
            <p className="text-xs sm:text-sm font-medium text-[#F8FAFC] flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
