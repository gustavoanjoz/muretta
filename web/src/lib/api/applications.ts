// Cadastro de loja nova (autocadastro). Rotas propostas em web/CONTRATO-API.md, seção 8.
// Fica separado da API do lojista: quem se cadastra ainda não tem loja nem precisa baixar o portal.
import type { StoreHours } from './types';

export type ApplicationStatus = 'in_review' | 'changes_requested' | 'approved' | 'rejected';
export type ApplicationSection = 'empresa' | 'endereco' | 'loja' | 'entrega' | 'acesso';

/** O que o formulário envia. Preços em centavos; CNPJ, CEP e telefones só com os caracteres, sem máscara. */
export interface ApplicationInput {
  company: { cnpj: string; legal_name: string; phone: string };
  address: { cep: string; street: string; number: string; complement: string | null; district: string; city: string; state: string };
  store: { name: string; category_ids: string[]; logo: string };
  delivery: {
    delivery_radius_km: number;
    prep_minutes: number;
    min_order_cents: number;
    delivery_fee_cents: number;
    car_delivery_fee_cents: number | null;
    free_delivery_over_cents: number | null;
    hours: StoreHours[];
  };
  owner: { name: string; email: string; phone: string; password?: string };
}

export interface Application {
  id: string;
  code: string; // curto, para a loja citar no atendimento
  status: ApplicationStatus;
  submitted_at: string;
  store_name: string;
  owner_email: string;
  /** Preenchido quando a equipe pede ajuste: o que corrigir e em qual etapa. */
  requests: { section: ApplicationSection; message: string }[];
  reject_reason: string | null;
  /** O que a equipe tinha pedido antes deste reenvio, para ela conferir se foi corrigido. */
  last_requests?: { section: ApplicationSection; message: string }[];
}

export interface ApplicationApi {
  mode: 'demo' | 'live';
  current(): Promise<Application | null>;
  submit(input: ApplicationInput): Promise<Application>;
  resubmit(id: string, input: ApplicationInput): Promise<Application>;
  /** Só na demonstração: mostra como a loja vê cada resposta da equipe. */
  simulate?(status: ApplicationStatus): Promise<Application>;
  reset?(): void;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const DEMO_KEY = 'mu_cadastro_enviado';
/** Dados enviados na demonstração, sem a senha: é daqui que a tela da equipe lê. */
export const DEMO_INPUT_KEY = 'mu_cadastro_enviado_dados';
const KEY = DEMO_KEY;

function keepInput(input: ApplicationInput) {
  const { password: _p, ...owner } = input.owner;
  try { localStorage.setItem(DEMO_INPUT_KEY, JSON.stringify({ ...input, owner })); } catch { /* sem espaço: só não aparece na fila */ }
}

const demo: ApplicationApi = {
  mode: 'demo',
  async current() {
    const saved = localStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Application) : null;
  },
  async submit(input) {
    await wait(700);
    keepInput(input);
    return save({
      id: crypto.randomUUID(),
      code: String(Math.floor(1000 + Math.random() * 9000)),
      status: 'in_review',
      submitted_at: new Date().toISOString(),
      store_name: input.store.name,
      owner_email: input.owner.email,
      requests: [],
      reject_reason: null,
    });
  },
  async resubmit(_id, input) {
    await wait(700);
    keepInput(input);
    const app = (await demo.current())!;
    return save({ ...app, status: 'in_review', submitted_at: new Date().toISOString(), store_name: input.store.name, owner_email: input.owner.email, requests: [], last_requests: app.requests });
  },
  async simulate(status) {
    const app = (await demo.current())!;
    return save({
      ...app,
      status,
      requests: status === 'changes_requested' ? [
        { section: 'loja', message: 'A foto está escura. Envie uma da fachada, de dia, em que dê para ler o nome da loja.' },
        { section: 'entrega', message: 'O horário de sábado não bate com o do seu perfil no Google. Confira qual está certo.' },
      ] : [],
      reject_reason: status === 'rejected' ? 'O CNPJ informado é de outro ramo de atividade.' : null,
    });
  },
  reset: () => { localStorage.removeItem(KEY); localStorage.removeItem(DEMO_INPUT_KEY); },
};

function save(a: Application) {
  localStorage.setItem(KEY, JSON.stringify(a));
  return a;
}

export const caller = (base: string) => async <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
  const token = localStorage.getItem('zr_token');
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `http_${res.status}`);
  return res.json();
};

function live(base: string): ApplicationApi {
  const call = caller(base);
  return {
    mode: 'live',
    async current() {
      if (!localStorage.getItem('zr_token')) return null;
      return (await call<{ application: Application | null }>('/v1/merchant/application')).application;
    },
    async submit(input) {
      const r = await call<{ token: string; application: Application }>('/v1/merchant/applications', 'POST', input);
      localStorage.setItem('zr_token', r.token);
      return r.application;
    },
    async resubmit(id, input) {
      return (await call<{ application: Application }>(`/v1/merchant/applications/${id}`, 'PATCH', input)).application;
    },
  };
}

const url = import.meta.env.VITE_API_URL as string | undefined;
export const applications: ApplicationApi = url ? live(url) : demo;
