import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ApiClient, DEFAULT_BASE_URL } from '../api/client';
import { appStorage } from './storage';

type BackendState = {
  baseURL: string;
  /** Token da sessão (Bearer). null = não entrou. */
  token: string | null;
  setBaseURL: (url: string) => void;
  setToken: (token: string | null) => void;
};

/** Servidor da API e sessão. O token fica só no aparelho. */
export const useBackend = create<BackendState>()(
  persist(
    (set) => ({
      baseURL: DEFAULT_BASE_URL,
      token: null,
      setBaseURL: (baseURL) => set({ baseURL }),
      setToken: (token) => set({ token }),
    }),
    { name: 'backend', storage: appStorage },
  ),
);

/** Cliente da API com o servidor e o token atuais. */
export function apiClient(): ApiClient {
  const { baseURL, token } = useBackend.getState();
  return new ApiClient(baseURL, token);
}
