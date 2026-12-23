// Fila de cadastros vista pela equipe. Rotas propostas em web/CONTRATO-API.md, seção 8.
import { caller, type Application, type ApplicationInput, type ApplicationSection, type ApplicationStatus } from './applications';

/** O que a Receita diz sobre o CNPJ, consultado pelo servidor. */
export interface Registry { situation: string; legal_name: string; cep: string; number: string; address: string }

export interface ApplicationRow extends Application { city: string; state: string; logo: string }
export interface ApplicationDetail extends ApplicationRow {
  input: ApplicationInput;
  /** null: a Receita não respondeu ou ainda não tem o CNPJ. */
  registry: Registry | null;
}

export type Decision =
  | { status: 'approved' }
  | { status: 'changes_requested'; requests: { section: ApplicationSection; message: string }[] }
  | { status: 'rejected'; reject_reason: string };

export interface AdminApi {
  mode: 'demo' | 'live';
  list(): Promise<ApplicationRow[]>;
  get(id: string): Promise<ApplicationDetail>;
  /** 409 already_decided quando outra pessoa da equipe decidiu antes. */
  decide(id: string, d: Decision): Promise<ApplicationDetail>;
  reset?(): void;
}

function live(base: string): AdminApi {
  const call = caller(base);
  return {
    mode: 'live',
    list: async () => (await call<{ applications: ApplicationRow[] }>('/v1/admin/applications')).applications,
    get: async (id) => (await call<{ application: ApplicationDetail }>(`/v1/admin/applications/${id}`)).application,
    decide: async (id, d) => (await call<{ application: ApplicationDetail }>(`/v1/admin/applications/${id}/decision`, 'POST', d)).application,
  };
}

let impl: AdminApi | null = null;
export async function getAdminApi(): Promise<AdminApi> {
  const url = import.meta.env.VITE_API_URL as string | undefined;
  impl ??= url ? live(url) : (await import('./admin-demo')).adminDemo;
  return impl;
}
export type { ApplicationStatus };
