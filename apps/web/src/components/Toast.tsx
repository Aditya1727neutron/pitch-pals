import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
}

interface ToastContextValue {
  toast: (title: string, kind?: ToastKind, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((title: string, kind: ToastKind = 'success', description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev.slice(-3), { id, title, kind, description }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const remove = (id: string) => setItems((prev) => prev.filter((item) => item.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-6 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className="pp-card p-3.5 flex items-start gap-3 animate-slot-pop"
            style={{
              borderLeft: `4px solid ${
                item.kind === 'error'
                  ? 'var(--red)'
                  : item.kind === 'info'
                    ? 'var(--amber)'
                    : 'var(--lime)'
              }`,
            }}
          >
            {item.kind === 'error' ? (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[var(--red)]" />
            ) : item.kind === 'info' ? (
              <Info className="w-5 h-5 shrink-0 mt-0.5 text-[var(--amber)]" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[var(--lime-text)]" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text)] leading-snug">{item.title}</p>
              {item.description && (
                <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed break-words">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => remove(item.id)}
              aria-label="Dismiss notification"
              className="text-[var(--muted)] hover:text-[var(--text)] p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
