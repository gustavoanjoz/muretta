/** Formata centavos em reais: 1890 → "R$ 18,90" (sem depender do Intl do aparelho). */
export function formatMoney(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centavos = (abs % 100).toString().padStart(2, '0');
  return `${negative ? '-' : ''}R$ ${reais},${centavos}`;
}

/** Partes do preço para o `PriceText`: "R$", "18" e ",90". */
export function moneyParts(cents: number): { currency: string; main: string; decimals: string } {
  const text = formatMoney(cents).replace('R$ ', '');
  const comma = text.lastIndexOf(',');
  return { currency: 'R$', main: text.slice(0, comma), decimals: text.slice(comma) };
}

/** "1,2 km" ou "850 m". */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/** Busca sem diferenciar maiúsculas nem acentos. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}
