// Validações dos formulários. Cada função recebe o texto com máscara.
const digits = (s: string) => s.replace(/\D/g, '');

/** CNPJ sem máscara: 12 letras ou números e 2 dígitos. Desde julho de 2026 os novos podem ter letras. */
export const plainCnpj = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Dígitos verificadores do CNPJ (módulo 11). Cada caractere vale o código ASCII menos 48, o que serve
 * tanto para o formato só de números quanto para o alfanumérico. */
export function isCnpj(v: string) {
  const c = plainCnpj(v);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const dv = (base: string) => {
    let sum = 0;
    for (let i = base.length - 1, w = 2; i >= 0; i--, w = w === 9 ? 2 : w + 1) sum += (base.charCodeAt(i) - 48) * w;
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(c.slice(0, 12));
  return c.slice(12) === `${d1}${dv(c.slice(0, 12) + d1)}`;
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
/** Fixo (10 dígitos) ou celular (11, começando com 9 depois do DDD). */
export const isPhone = (v: string) => /^[1-9][1-9](\d{8}|9\d{8})$/.test(digits(v));
export const isMobile = (v: string) => /^[1-9][1-9]9\d{8}$/.test(digits(v));
export const isCep = (v: string) => /^\d{8}$/.test(digits(v));
export const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export const isUf = (v: string) => UFS.includes(v.toUpperCase());

/** "CENTER OKINALAR LTDA" vira "Center Okinalar Ltda": a Receita devolve tudo em maiúsculas. */
export function titleCase(v: string) {
  const small = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o']);
  const keep = new Set(['ME', 'EPP', 'MEI', 'S/A', 'SA', 'EIRELI', 'II', 'III', 'IV']);
  return v.trim().toLowerCase().split(/\s+/).map((w, i) => {
    if (keep.has(w.toUpperCase())) return w.toUpperCase();
    return i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}
