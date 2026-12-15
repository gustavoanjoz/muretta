import { create } from 'zustand';

/** Foto escolhida na Busca e termo tocado no resultado (volta para o campo da Busca). */
export const usePhotoSearch = create<{
  photoUri: string | null;
  pendingTerm: string | null;
  setPhoto: (uri: string | null) => void;
  setPendingTerm: (term: string | null) => void;
}>()((set) => ({
  photoUri: null,
  pendingTerm: null,
  setPhoto: (photoUri) => set({ photoUri }),
  setPendingTerm: (pendingTerm) => set({ pendingTerm }),
}));
