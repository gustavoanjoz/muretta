import { AccessibilityInfo } from 'react-native';
import { create } from 'zustand';

export type SnackbarTone = 'info' | 'success' | 'error';

type Message = { id: number; text: string; tone: SnackbarTone; actionTitle?: string; action?: () => void };

type SnackbarState = {
  current: Message | null;
  show: (text: string, options?: { tone?: SnackbarTone; actionTitle?: string; action?: () => void }) => void;
  dismiss: () => void;
};

let hideTimer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;

/** Avisos curtos embaixo da tela ("Adicionado ao carrinho"...). Qualquer tela chama `snackbar.show`. */
export const useSnackbar = create<SnackbarState>()((set) => ({
  current: null,
  show: (text, options = {}) => {
    clearTimeout(hideTimer);
    set({ current: { id: nextId++, text, tone: options.tone ?? 'info', actionTitle: options.actionTitle, action: options.action } });
    AccessibilityInfo.announceForAccessibility(text);
    hideTimer = setTimeout(() => set({ current: null }), options.actionTitle ? 4000 : 2500);
  },
  dismiss: () => {
    clearTimeout(hideTimer);
    set({ current: null });
  },
}));

export const snackbar = {
  show: (...args: Parameters<SnackbarState['show']>) => useSnackbar.getState().show(...args),
};
