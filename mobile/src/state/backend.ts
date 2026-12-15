import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ApiClient, DEFAULT_BASE_URL, SERVERS } from '../api/client';
import { appStorage } from './storage';

/** Perfil da conta no servidor (GET /v1/me). */
export type ServerUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  role?: string | null;
  hasAvatar?: boolean | null;
};

type BackendState = {
  baseURL: string;
  /** Token da sessão (Bearer). null = não entrou. */
  token: string | null;
  user: ServerUser | null;
  /** Muda quando a foto da conta muda, para a imagem recarregar. */
  avatarVersion: number;
  setBaseURL: (url: string) => void;
  setToken: (token: string | null) => void;
  setUser: (user: ServerUser | null) => void;
  bumpAvatar: () => void;
};

/** Servidor da API e sessão. O token fica só no aparelho. */
export const useBackend = create<BackendState>()(
  persist(
    (set) => ({
      baseURL: DEFAULT_BASE_URL,
      token: null,
      user: null,
      avatarVersion: 0,
      setBaseURL: (baseURL) => set({ baseURL }),
      setToken: (token) => set({ token, ...(token ? {} : { user: null }) }),
      setUser: (user) => set({ user }),
      bumpAvatar: () => set((s) => ({ avatarVersion: s.avatarVersion + 1 })),
    }),
    { name: 'backend', storage: appStorage },
  ),
);

/** Cliente da API com o servidor e o token atuais. */
export function apiClient(): ApiClient {
  const { baseURL, token } = useBackend.getState();
  return new ApiClient(baseURL, token);
}

/** Conta de lojista (ou admin): mostra "Minha loja". */
export function isMerchant(state: { token: string | null; user: ServerUser | null }): boolean {
  return !!state.token && (state.user?.role === 'merchant' || state.user?.role === 'admin');
}

/** Nome curto do servidor atual para a Conta. */
export function SERVER_TITLE(url: string): string {
  return SERVERS.find((s) => s.url === url)?.title.split(' (')[0] ?? 'Outro';
}
