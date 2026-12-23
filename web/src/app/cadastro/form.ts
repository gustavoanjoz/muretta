// Dados do cadastro: valores do formulário, validação por etapa, rascunho e envio.
import type { ApplicationInput, ApplicationSection } from '@/lib/api/applications';
import { centsToMoney, moneyToCents } from '../lib/format';
import { isCep, isCnpj, isEmail, isMobile, isPhone, isTime, isUf, plainCnpj } from '../lib/validate';

export const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export interface Form {
  cnpj: string; legalName: string; phone: string;
  cep: string; street: string; number: string; complement: string; district: string; city: string; state: string;
  photo: string; storeName: string; categories: string[];
  radius: string; prep: string; min: string; fee: string; carFee: string; freeOver: string;
  hours: { open: boolean; from: string; to: string }[];
  ownerName: string; email: string; ownerPhone: string; password: string;
}

export const EMPTY: Form = {
  cnpj: '', legalName: '', phone: '',
  cep: '', street: '', number: '', complement: '', district: '', city: '', state: '',
  photo: '', storeName: '', categories: [],
  radius: '', prep: '', min: '', fee: '', carFee: '', freeOver: '',
  hours: DAYS.map((_, d) => ({ open: d > 0, from: '08:00', to: d === 6 ? '13:00' : '18:00' })),
  ownerName: '', email: '', ownerPhone: '', password: '',
};

export type StepId = ApplicationSection | 'revisao';
export const STEPS: { id: StepId; label: string }[] = [
  { id: 'empresa', label: 'Empresa' },
  { id: 'endereco', label: 'Endereço' },
  { id: 'loja', label: 'Loja no app' },
  { id: 'entrega', label: 'Entrega e horários' },
  { id: 'acesso', label: 'Acesso ao portal' },
  { id: 'revisao', label: 'Revisão' },
];

export type Errors = Record<string, string>;

/** Erros da etapa, na ordem em que os campos aparecem: o foco vai para o primeiro. */
export function validate(step: StepId, f: Form, hasAccount: boolean): Errors {
  const e: Errors = {};
  const need = (k: keyof Form, msg: string) => { if (!String(f[k]).trim()) e[k] = msg; };
  if (step === 'empresa') {
    if (!f.cnpj) e.cnpj = 'Digite o CNPJ da loja.';
    else if (plainCnpj(f.cnpj).length < 14) e.cnpj = 'Faltam caracteres. O CNPJ tem 14.';
    else if (!isCnpj(f.cnpj)) e.cnpj = 'Este CNPJ não é válido. Confira se algum caractere foi trocado.';
    need('legalName', 'Digite a razão social, como está no cartão CNPJ.');
    if (!isPhone(f.phone)) e.phone = 'Digite o telefone com DDD.';
  }
  if (step === 'endereco') {
    if (!isCep(f.cep)) e.cep = 'Digite os 8 números do CEP.';
    need('street', 'Digite a rua.');
    need('number', 'Digite o número ou S/N.');
    need('district', 'Digite o bairro.');
    need('city', 'Digite a cidade.');
    if (!isUf(f.state)) e.state = 'Digite a sigla do estado, como SP.';
  }
  if (step === 'loja') {
    if (!f.photo) e.photo = 'Escolha uma foto da loja.';
    need('storeName', 'Digite o nome que o cliente vai ver.');
    if (!f.categories.length) e.categories = 'Marque pelo menos uma categoria.';
  }
  if (step === 'entrega') {
    if (!Number(f.radius)) e.radius = 'Digite até quantos quilômetros a loja entrega.';
    if (!Number(f.prep)) e.prep = 'Digite em quantos minutos o pedido fica pronto.';
    need('fee', 'Digite o valor. Se a entrega for grátis, digite 0.');
    f.hours.forEach((h, d) => {
      if (!h.open) return;
      if (!isTime(h.from) || !isTime(h.to)) e[`h${d}`] = 'Use horas e minutos, como 08:00.';
      else if (h.from >= h.to) e[`h${d}`] = 'O fechamento precisa ser depois da abertura.';
    });
    if (!f.hours.some((h) => h.open)) e.hours = 'Ligue pelo menos um dia.';
  }
  if (step === 'acesso') {
    if (f.ownerName.trim().split(/\s+/).length < 2) e.ownerName = 'Digite nome e sobrenome.';
    if (!isMobile(f.ownerPhone)) e.ownerPhone = 'Digite o celular com DDD e 9 na frente.';
    if (!isEmail(f.email)) e.email = 'Digite um e-mail completo, como nome@loja.com.br.';
    if (!hasAccount && f.password.length < 8) e.password = 'Use pelo menos 8 caracteres.';
  }
  return e;
}

const digits = (s: string) => s.replace(/\D/g, '');
/** Taxa zero é resposta válida ("entrega grátis"); maskMoney apagaria o zero. */
export const maskFee = (v: string, mask: (v: string) => string) => (/^0+$/.test(digits(v)) ? '0' : mask(v));
export const moneyLabel = (v: string) => `R$ ${centsToMoney(moneyToCents(v))}`;

export function toInput(f: Form, hasAccount: boolean): ApplicationInput {
  return {
    company: { cnpj: plainCnpj(f.cnpj), legal_name: f.legalName.trim(), phone: digits(f.phone) },
    address: {
      cep: digits(f.cep), street: f.street.trim(), number: f.number.trim(), complement: f.complement.trim() || null,
      district: f.district.trim(), city: f.city.trim(), state: f.state,
    },
    store: { name: f.storeName.trim(), category_ids: f.categories, logo: f.photo },
    delivery: {
      delivery_radius_km: Number(f.radius), prep_minutes: Number(f.prep),
      min_order_cents: moneyToCents(f.min), delivery_fee_cents: moneyToCents(f.fee),
      car_delivery_fee_cents: f.carFee ? moneyToCents(f.carFee) : null,
      free_delivery_over_cents: f.freeOver ? moneyToCents(f.freeOver) : null,
      hours: f.hours.flatMap((h, d) => (h.open ? [{ weekday: d, opens_at: h.from, closes_at: h.to }] : [])),
    },
    owner: {
      name: f.ownerName.trim(), email: f.email.trim().toLowerCase(), phone: digits(f.ownerPhone),
      ...(hasAccount ? {} : { password: f.password }),
    },
  };
}

// Rascunho neste navegador. A senha nunca é gravada; a foto fica à parte para não ser regravada a cada tecla.
const KEY = 'mu_cadastro';
const PHOTO = 'mu_cadastro_foto';

export function loadDraft(): Form {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Form>;
    return { ...EMPTY, ...saved, photo: localStorage.getItem(PHOTO) ?? '', password: '' };
  } catch {
    return EMPTY;
  }
}
export function saveDraft({ photo: _p, password: _s, ...rest }: Form) {
  try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* navegador sem espaço: segue sem rascunho */ }
}
export function savePhoto(photo: string) {
  try { localStorage.setItem(PHOTO, photo); } catch { /* idem */ }
}
export function clearDraft() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(PHOTO);
}

/** Reduz a foto no próprio navegador (até 1000 px, JPEG): foto de celular de 5 MB vira cerca de 150 KB. */
export async function shrinkPhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL('image/jpeg', 0.82);
}
