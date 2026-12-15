import { formatMoney } from './money';

/**
 * Máscaras dos campos de texto (regra de design: todo campo com formato conhecido é formatado
 * enquanto a pessoa digita). Mesmas regras do app SwiftUI (Views/Masks.swift).
 */
export type MaskKind = 'phone' | 'cep' | 'money' | 'uf' | 'emailOrPhone' | { digits: number };

/** Só os dígitos; tira o +55 de celulares colados com código do país. */
export function phoneDigits(text: string): string {
  let d = text.replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  return d;
}

function formatPhone(d: string): string {
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  const split = d.length === 11 ? 5 : 4;
  if (rest.length <= split) return `(${ddd}) ${rest}`;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

export function applyMask(mask: MaskKind, text: string): string {
  if (typeof mask === 'object') return text.replace(/\D/g, '').slice(0, mask.digits);
  switch (mask) {
    case 'phone':
      return formatPhone(phoneDigits(text).slice(0, 11));
    case 'cep': {
      const d = text.replace(/\D/g, '').slice(0, 8);
      return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    }
    case 'money': {
      const d = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
      return d ? formatMoney(Number(d)) : '';
    }
    case 'uf':
      return text
        .replace(/[^A-Za-zÀ-ÿ]/g, '')
        .slice(0, 2)
        .toUpperCase();
    case 'emailOrPhone': {
      const trimmed = text.trim();
      const looksLikePhone = trimmed.length > 0 && /^[\d ()\-+]+$/.test(trimmed);
      return looksLikePhone ? applyMask('phone', trimmed) : text;
    }
  }
}

/** Valor em centavos de um campo com máscara de dinheiro. */
export function centsFromMoney(text: string): number | null {
  const d = text.replace(/\D/g, '');
  return d ? Number(d) : null;
}
