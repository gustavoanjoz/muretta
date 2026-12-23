/** Há quanto tempo a loja espera, em unidade única: "há 40 min", "há 5 h", "há 2 dias". */
export function waiting(iso: string, now = Date.now()) {
  const min = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000));
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'há 1 dia' : `há ${d} dias`;
}
