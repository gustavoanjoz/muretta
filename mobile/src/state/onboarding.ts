import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { appStorage } from './storage';

type OnboardingState = {
  /** A abertura (Entrar / Criar conta) já apareceu uma vez. */
  askedLogin: boolean;
  /** O endereço já foi pedido uma vez; depois, só pela barra "Entregar em". */
  askedAddress: boolean;
  mark: (key: 'askedLogin' | 'askedAddress') => void;
};

export const useOnboarding = create<OnboardingState>()(
  persist((set) => ({ askedLogin: false, askedAddress: false, mark: (key) => set({ [key]: true }) }), { name: 'onboarding', storage: appStorage }),
);

/** Espera os dados salvos no aparelho carregarem (zustand persist). */
export function whenHydrated(stores: { persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void } }[], run: () => void): () => void {
  const pending = stores.filter((s) => !s.persist.hasHydrated());
  if (!pending.length) {
    run();
    return () => undefined;
  }
  let left = pending.length;
  const unsubs = pending.map((s) =>
    s.persist.onFinishHydration(() => {
      left -= 1;
      if (left === 0) run();
    }),
  );
  return () => unsubs.forEach((u) => u());
}
