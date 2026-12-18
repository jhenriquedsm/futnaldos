'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

type ToastVariant = 'green' | 'gold' | 'sky' | 'coral';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

const VARIANT_STYLES: Record<ToastVariant, string> = {
  green: 'bg-[var(--fn-green-500)] text-white border-[var(--fn-green-600)]',
  gold: 'bg-[var(--fn-gold-500)] text-[#3a2500] border-[var(--fn-gold-600)]',
  sky: 'bg-[var(--fn-sky-500)] text-white border-[var(--fn-sky-600)]',
  coral: 'bg-[var(--fn-coral-500)] text-white border-[var(--fn-coral-600)]',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, variant: ToastVariant = 'green') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed inset-x-4 bottom-24 z-[300] flex flex-col items-center gap-2 pointer-events-none sm:inset-x-auto sm:right-6 sm:items-end lg:bottom-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`fn-toast-anim pointer-events-auto w-full max-w-sm rounded-2xl border-2 px-4 py-3 text-center font-display text-sm font-bold shadow-lg sm:w-auto sm:text-left ${VARIANT_STYLES[item.variant]}`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
