import { create } from 'zustand';

export type ToastVariant = 'default' | 'info' | 'success' | 'warning' | 'destructive';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: ToastItem[];
  show: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

const TOAST_DURATION_MS = 4000;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (toastItem) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toastItem, id }] }));
    setTimeout(() => get().dismiss(id), TOAST_DURATION_MS);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}));

/** Imperative API for use outside React (services, mutation callbacks). */
export const toast = {
  show: (title: string, description?: string) =>
    useToastStore.getState().show({ title, description, variant: 'default' }),
  info: (title: string, description?: string) =>
    useToastStore.getState().show({ title, description, variant: 'info' }),
  success: (title: string, description?: string) =>
    useToastStore.getState().show({ title, description, variant: 'success' }),
  warning: (title: string, description?: string) =>
    useToastStore.getState().show({ title, description, variant: 'warning' }),
  error: (title: string, description?: string) =>
    useToastStore.getState().show({ title, description, variant: 'destructive' }),
};
