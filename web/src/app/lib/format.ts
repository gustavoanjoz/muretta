// Formatação em pt-BR. Formatadores criados uma vez só: criar Intl a cada linha da tabela custa caro.
import type { OrderStatus, PaymentMethod, Unit } from '@/lib/api/types';
import { formatAmount } from '@/components/lime/ui/amount';

/** Centavos para "R$ 12,40", pelo formatAmount do Lime (sinal, separadores e algarismos tabulares). */
export const brl = (cents: number) => formatAmount(cents / 100);

const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dayMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
const weekdayShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const num = new Intl.NumberFormat('pt-BR');

export const hhmm = (iso: string) => time.format(new Date(iso));
export const shortDate = (iso: string) => dayMonth.format(new Date(iso)).replace('.', '');
export const weekday = (iso: string) => weekdayShort.format(new Date(iso)).replace('.', '');
export const int = (n: number) => num.format(n);

/** "agora", "há 4 min", "há 1 h 20 min". */
export function since(iso: string, now: number) {
  const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return `há ${h} h${m % 60 ? ` ${m % 60} min` : ''}`;
}

/** Minutos até o prazo prometido; negativo quando atrasado. */
export const minutesLeft = (iso: string, now: number) => Math.round((Date.parse(iso) - now) / 60000);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Novo',
  accepted: 'Aceito',
  preparing: 'Em separação',
  out_for_delivery: 'Saiu para entrega',
  delivered: 'Entregue',
  canceled: 'Cancelado pelo cliente',
  rejected: 'Recusado',
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  pix_on_delivery: 'Pix na entrega',
  cash: 'Dinheiro',
  card_on_delivery: 'Cartão na entrega',
};

export const UNIT_LABEL: Record<Unit, string> = {
  un: 'un', kg: 'kg', m: 'm', m2: 'm²', l: 'L', saco: 'saco', cx: 'cx', pct: 'pct',
};

export const SUBSTITUTION_LABEL = {
  similar: 'Pode trocar por um parecido',
  call: 'Ligar antes de trocar',
  remove: 'Tirar o item do pedido',
} as const;

// ---------- Máscaras (regra do projeto: todo campo tem máscara) ----------

const digits = (s: string) => s.replace(/\D/g, '');

export function maskPhone(v: string) {
  const d = digits(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function maskCep(v: string) {
  const d = digits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** Aceita letras nas 12 primeiras posições (CNPJ alfanumérico, em vigor desde julho de 2026). */
export function maskCnpj(v: string) {
  const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const d = c.slice(0, 12) + digits(c.slice(12)).slice(0, 2);
  return d
    .replace(/^(.{2})(.)/, '$1.$2')
    .replace(/^(.{6})(.)/, '$1.$2')
    .replace(/^(.{10})(.)/, '$1/$2')
    .replace(/^(.{15})(.)/, '$1-$2');
}

export function maskTime(v: string) {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

/** Campo de dinheiro: digita-se só números e os centavos entram pela direita ("1290" vira "12,90"). */
export function maskMoney(v: string) {
  const d = digits(v).replace(/^0+/, '').slice(0, 9);
  if (!d) return '';
  const cents = Number(d);
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export const moneyToCents = (v: string) => Number(digits(v) || '0');
export const centsToMoney = (c: number | null | undefined) =>
  c == null ? '' : (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const maskInt = (v: string, max = 6) => digits(v).slice(0, max);

/** Link do Google Maps para um endereço (abre o app do Maps no celular). */
export function mapsUrl(parts: (string | null | undefined)[]): string {
  const q = parts.filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
