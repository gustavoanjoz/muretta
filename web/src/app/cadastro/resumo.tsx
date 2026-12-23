// Resumo dos dados de um cadastro, por etapa. A loja vê na revisão e a equipe vê na ficha.
import type { ReactNode } from 'react';
import type { ApplicationInput, ApplicationSection } from '@/lib/api/applications';
import { CATEGORIES } from '@/lib/api/categories';
import type { StoreHours } from '@/lib/api/types';
import { brl, maskCep, maskCnpj, maskPhone } from '../lib/format';
import { DAYS } from './form';

export type Row = [string, ReactNode];

/** Junta dias seguidos com o mesmo horário: "Segunda a sexta: 08:00 às 18:00". */
function hoursText(hours: StoreHours[]) {
  const lines: { from: number; to: number; text: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const h = hours.find((x) => x.weekday === d);
    const text = h ? `${h.opens_at} às ${h.closes_at}` : 'fechada';
    const prev = lines[lines.length - 1];
    if (prev?.text === text) prev.to = d; else lines.push({ from: d, to: d, text });
  }
  return lines.map((l) => `${DAYS[l.from]}${l.to !== l.from ? ` a ${DAYS[l.to].toLowerCase()}` : ''}: ${l.text}`);
}

export const addressText = (a: ApplicationInput['address']) =>
  `${a.street}, ${a.number}${a.complement ? `, ${a.complement}` : ''}, ${a.district}, ${a.city} (${a.state}), CEP ${maskCep(a.cep)}`;

export function summarize({ company, address, store, delivery: d, owner }: ApplicationInput, photoSize: 'sm' | 'lg' = 'sm'): Record<ApplicationSection, Row[]> {
  const px = photoSize === 'lg' ? 240 : 96;
  return {
    empresa: [['CNPJ', maskCnpj(company.cnpj)], ['Razão social', company.legal_name], ['Telefone', maskPhone(company.phone)]],
    endereco: [['Endereço', addressText(address)]],
    loja: [
      ['Foto', <img key="foto" src={store.logo} alt={`Foto da loja ${store.name}`} width={px} height={px} className={`${photoSize === 'lg' ? 'size-60' : 'size-24'} max-w-full rounded-panel object-cover`} />],
      ['Nome', store.name],
      ['Vende', CATEGORIES.filter((c) => store.category_ids.includes(c.id)).map((c) => c.name).join(', ')],
    ],
    entrega: [
      ['Raio', `${d.delivery_radius_km} km`],
      ['Separação', `${d.prep_minutes} minutos`],
      ['Taxa de entrega', d.delivery_fee_cents ? brl(d.delivery_fee_cents) : 'Grátis'],
      ...(d.car_delivery_fee_cents != null ? [['Taxa de carro', brl(d.car_delivery_fee_cents)] as Row] : []),
      ...(d.min_order_cents ? [['Pedido mínimo', brl(d.min_order_cents)] as Row] : []),
      ...(d.free_delivery_over_cents ? [['Frete grátis', `acima de ${brl(d.free_delivery_over_cents)}`] as Row] : []),
      ['Horários', hoursText(d.hours).map((l) => <span key={l} className="block tabular-nums">{l}</span>)],
    ],
    acesso: [['Responsável', owner.name], ['Celular', maskPhone(owner.phone)], ['E-mail', owner.email]],
  };
}

export function SummaryList({ rows }: { rows: Row[] }) {
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-3 text-base sm:grid-cols-[9rem_minmax(0,1fr)]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-fg-2 max-sm:-mb-2.5">{k}</dt>
          <dd className="wrap-anywhere">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
