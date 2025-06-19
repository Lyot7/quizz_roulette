"use client";

import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose?: () => void;
}

export function Toast({ message, type = 'info', duration = 5000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const startTime = Date.now();
    const endTime = startTime + duration;

    const updateProgress = () => {
      const now = Date.now();
      const remaining = Math.max(0, endTime - now);
      const newProgress = (remaining / duration) * 100;
      setProgress(newProgress);

      if (remaining > 0) {
        requestAnimationFrame(updateProgress);
      } else {
        setIsVisible(false);
        onClose?.();
      }
    };

    requestAnimationFrame(updateProgress);

    return () => {
      setIsVisible(false);
      onClose?.();
    };
  }, [duration, onClose]);

  if (!isVisible) return null;

  const getToastClasses = () => {
    switch (type) {
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'info':
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getProgressBgClasses = () => {
    switch (type) {
      case 'error':
        return 'bg-red-200';
      case 'success':
        return 'bg-green-200';
      case 'warning':
        return 'bg-yellow-200';
      case 'info':
      default:
        return 'bg-blue-200';
    }
  };

  const getProgressBarClasses = () => {
    switch (type) {
      case 'error':
        return 'bg-red-500';
      case 'success':
        return 'bg-green-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'info':
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 flex items-center gap-2 rounded-lg p-4 shadow-lg transition-all duration-300',
        getToastClasses()
      )}
      role="alert"
    >
      <div className="flex flex-col">
        <div className="font-medium">{message}</div>
        <div
          className={cn('h-1 mt-2 rounded-full', getProgressBgClasses())}
        >
          <div
            className={cn('h-1 rounded-full transition-all duration-200', getProgressBarClasses())}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      <button
        onClick={() => {
          setIsVisible(false);
          onClose?.();
        }}
        className="ml-auto text-gray-500 hover:text-gray-700"
        aria-label="Fermer"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Array<{ id: string; props: ToastProps }>>([]);

  const addToast = (props: Omit<ToastProps, 'onClose'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, props: { ...props, onClose: () => removeToast(id) } }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <div className="fixed bottom-0 right-0 z-50 p-4 space-y-4">
      {toasts.map(({ id, props }) => (
        <Toast key={id} {...props} />
      ))}
    </div>
  );
}

// Context pour gérer les toasts globalement
import { createContext, useContext } from 'react';

interface ToastContextType {
  showToast: (props: Omit<ToastProps, 'onClose'>) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: string; props: ToastProps }>>([]);

  const showToast = (props: Omit<ToastProps, 'onClose'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, props: { ...props, onClose: () => removeToast(id) } }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-0 right-0 z-50 p-4 space-y-4">
        {toasts.map(({ id, props }) => (
          <Toast key={id} {...props} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
} 