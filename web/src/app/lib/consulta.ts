// Consulta de CNPJ e CEP na BrasilAPI (pública e grátis), para a loja digitar menos.
// Se ela falhar ou demorar, o formulário continua: tudo pode ser preenchido à mão.
import { maskCep, maskPhone } from './format';
import { plainCnpj, titleCase } from './validate';

const BASE = 'https://brasilapi.com.br/api';

export type Lookup<T> = { status: 'found'; data: T } | { status: 'not_found' } | { status: 'failed' };

async function get<T>(path: string, signal: AbortSignal): Promise<Lookup<T>> {
  try {
    const res = await fetch(BASE + path, { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) });
    if (res.status === 404) return { status: 'not_found' };
    if (!res.ok) return { status: 'failed' };
    return { status: 'found', data: (await res.json()) as T };
  } catch {
    return { status: 'failed' };
  }
}

export interface CompanyInfo {
  legalName: string; tradeName: string; phone: string; situation: string;
  cep: string; street: string; number: string; complement: string; district: string; city: string; state: string;
}

export async function lookupCnpj(cnpj: string, signal: AbortSignal): Promise<Lookup<CompanyInfo>> {
  const r = await get<Record<string, string | null>>(`/cnpj/v1/${plainCnpj(cnpj)}`, signal);
  if (r.status !== 'found') return r;
  const d = r.data;
  const t = (k: string) => titleCase(String(d[k] ?? ''));
  const number = String(d.numero ?? '').replace(/\D/g, '').replace(/^0+/, '');
  return {
    status: 'found',
    data: {
      legalName: t('razao_social'), tradeName: t('nome_fantasia'), phone: maskPhone(String(d.ddd_telefone_1 ?? '')),
      situation: String(d.descricao_situacao_cadastral ?? '').toUpperCase(),
      cep: maskCep(String(d.cep ?? '').padStart(d.cep ? 8 : 0, '0')),
      street: [t('descricao_tipo_de_logradouro'), t('logradouro')].filter(Boolean).join(' '),
      number, complement: t('complemento'), district: t('bairro'), city: t('municipio'), state: String(d.uf ?? ''),
    },
  };
}

export interface CepInfo { street: string; district: string; city: string; state: string }

export async function lookupCep(cep: string, signal: AbortSignal): Promise<Lookup<CepInfo>> {
  const r = await get<Record<string, string | null>>(`/cep/v2/${cep.replace(/\D/g, '')}`, signal);
  if (r.status !== 'found') return r;
  const d = r.data;
  return { status: 'found', data: { street: d.street ?? '', district: d.neighborhood ?? '', city: d.city ?? '', state: d.state ?? '' } };
}
