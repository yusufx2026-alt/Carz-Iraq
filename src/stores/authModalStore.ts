import { create } from 'zustand';

interface AuthModalOptions {
  title?: string;
  description?: string;
  actionName?: string;
  onPendingAction?: () => void;
}

interface AuthModalState {
  isOpen: boolean;
  title: string;
  description: string;
  actionName?: string;
  pendingAction: (() => void) | null;

  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  executePendingAction: () => void;
}

export const useAuthModalStore = create<AuthModalState>((set, get) => ({
  isOpen: false,
  title: 'Welcome to Carz Iraq',
  description: 'Sign in or create a free account to continue.',
  actionName: undefined,
  pendingAction: null,

  openAuthModal: (options) => {
    set({
      isOpen: true,
      title: options?.title || 'Welcome to Carz Iraq',
      description:
        options?.description ||
        'Sign in or create a free account to access all customer features.',
      actionName: options?.actionName,
      pendingAction: options?.onPendingAction ?? null,
    });
  },

  closeAuthModal: () => {
    set({
      isOpen: false,
      pendingAction: null,
    });
  },

  executePendingAction: () => {
    const action = get().pendingAction;
    if (action) {
      try {
        action();
      } catch (err) {
        console.warn('[AuthModalStore] Failed to execute pending action:', err);
      }
      set({ pendingAction: null, isOpen: false });
    }
  },
}));
