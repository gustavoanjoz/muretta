import { ApiError } from '../api/errors';
import { formatPhone } from '../lib/contact';
import { useAccount } from './account';
import { apiClient, type ServerUser, useBackend } from './backend';
import { disconnectAll, resumeOrders } from './orders';

/** Entrar, cadastro e perfil na API /v1 (mesmo fluxo do BackendStore do SwiftUI). */

type SessionResponse = { token: string };

async function adoptToken(token: string): Promise<ServerUser | null> {
  useBackend.getState().setToken(token);
  const user = await refreshMe();
  if (user) adoptProfile(user);
  void resumeOrders();
  return user;
}

/** Copia nome, e-mail e celular da conta para "Seus dados" (sem apagar o que já foi digitado). */
function adoptProfile(user: ServerUser) {
  const { profile, setProfile } = useAccount.getState();
  setProfile({
    name: user.name || profile.name,
    email: user.email || profile.email,
    phone: user.phone ? formatPhone(user.phone) : profile.phone,
  });
}

/** Lê o perfil do servidor (papel da conta, foto). Sessão vencida faz logout. */
export async function refreshMe(): Promise<ServerUser | null> {
  if (!useBackend.getState().token) return null;
  try {
    const me = await apiClient().send<{ user: ServerUser }>('GET', 'v1/me');
    useBackend.getState().setUser(me.user);
    return me.user;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) useBackend.getState().setToken(null);
    return null;
  }
}

/** Existe conta com senha para esse e-mail ou celular? Conta antiga só com código conta como "sem senha". */
export async function lookupAccount(identifier: string): Promise<boolean> {
  const r = await apiClient().send<{ exists: boolean; hasPassword?: boolean | null }>('POST', 'v1/auth/lookup', { body: { identifier } });
  return r.exists && (r.hasPassword ?? true);
}

export async function passwordLogin(identifier: string, password: string): Promise<ServerUser | null> {
  const r = await apiClient().send<SessionResponse>('POST', 'v1/auth/password/login', { body: { identifier, password } });
  return adoptToken(r.token);
}

/** Pede o código no e-mail. Com o servidor em modo de teste, ele volta na resposta (`dev_code`). */
export async function startEmailCode(email: string): Promise<string | null> {
  const r = await apiClient().send<{ devCode?: string | null }>('POST', 'v1/auth/email/start', { body: { email } });
  return r.devCode ?? null;
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const r = await apiClient().send<SessionResponse>('POST', 'v1/auth/email/verify', { body: { email, code } });
  await adoptToken(r.token);
}

/** Fim do cadastro: grava senha, nome e celular na conta com sessão aberta. */
export async function setPassword(password: string, name: string, phone?: string): Promise<void> {
  await apiClient().send('POST', 'v1/auth/password/set', { body: { password, name, phone } });
  const user = await refreshMe();
  if (user) adoptProfile({ ...user, name, phone: phone ?? user.phone });
}

/** Envia nome e celular de "Seus dados" para o servidor. */
export async function syncProfile(): Promise<void> {
  if (!useBackend.getState().token) return;
  const { profile } = useAccount.getState();
  const phone = profile.phone.replace(/\D/g, '');
  await apiClient()
    .send<{ user: ServerUser }>('PATCH', 'v1/me', { body: { name: profile.name, phone } })
    .then((r) => r?.user && useBackend.getState().setUser(r.user))
    .catch(() => undefined);
}

export async function logout(): Promise<void> {
  if (useBackend.getState().token) await apiClient().send('POST', 'v1/auth/logout').catch(() => undefined);
  disconnectAll();
  useBackend.getState().setToken(null);
}

// MARK: Foto do perfil (D1, no servidor)

export async function uploadAvatar(fileUri: string): Promise<void> {
  await apiClient().upload('PUT', 'v1/me/avatar', fileUri, 'image/jpeg');
  const { user, setUser, bumpAvatar } = useBackend.getState();
  if (user) setUser({ ...user, hasAvatar: true });
  bumpAvatar();
}

export async function deleteAvatar(): Promise<void> {
  await apiClient().send('DELETE', 'v1/me/avatar').catch(() => undefined);
  const { user, setUser, bumpAvatar } = useBackend.getState();
  if (user) setUser({ ...user, hasAvatar: false });
  bumpAvatar();
}
