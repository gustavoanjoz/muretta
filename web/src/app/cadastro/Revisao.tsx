import { applications, type ApplicationSection } from '@/lib/api/applications';
import { CATEGORIES } from '@/lib/api/categories';
import { Checkbox } from '@/components/lime/ui/checkbox';
import { onLinkClick } from '../lib/router';
import { moneyToCents } from '../lib/format';
import { DAYS, moneyLabel, STEPS, type Form } from './form';

/** Junta dias seguidos com o mesmo horário: "Segunda a sexta, 08:00 às 18:00". */
function hoursText(hours: Form['hours']) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const lines: { from: number; to: number; text: string }[] = [];
  for (const d of order) {
    const h = hours[d];
    const text = h.open ? `${h.from} às ${h.to}` : 'fechada';
    const prev = lines[lines.length - 1];
    if (prev?.text === text) prev.to = d; else lines.push({ from: d, to: d, text });
  }
  return lines.map((l) => `${DAYS[l.from]}${l.to !== l.from ? ` a ${DAYS[l.to].toLowerCase()}` : ''}: ${l.text}`);
}

export function Review({ f, agreed, onAgree, agreeError, hasAccount }: {
  f: Form; agreed: boolean; onAgree: (v: boolean) => void; agreeError: boolean; hasAccount: boolean;
}) {
  const delivery = [
    ['Raio', `${f.radius} km`],
    ['Separação', `${f.prep} minutos`],
    ['Taxa de entrega', moneyToCents(f.fee) ? moneyLabel(f.fee) : 'Grátis'],
    ...(f.carFee ? [['Taxa de carro', moneyLabel(f.carFee)]] : []),
    ...(f.min ? [['Pedido mínimo', moneyLabel(f.min)]] : []),
    ...(f.freeOver ? [['Frete grátis', `acima de ${moneyLabel(f.freeOver)}`]] : []),
  ];
  const groups: Record<ApplicationSection, [string, React.ReactNode][]> = {
    empresa: [['CNPJ', f.cnpj], ['Razão social', f.legalName], ['Telefone', f.phone]],
    endereco: [['Endereço', `${f.street}, ${f.number}${f.complement ? `, ${f.complement}` : ''}, ${f.district}, ${f.city} (${f.state}), CEP ${f.cep}`]],
    loja: [
      ['Foto', <img key="foto" src={f.photo} alt="Foto da loja" width={96} height={96} className="size-24 rounded-panel object-cover" />],
      ['Nome', f.storeName],
      ['Vende', CATEGORIES.filter((c) => f.categories.includes(c.id)).map((c) => c.name).join(', ')],
    ],
    entrega: [...(delivery as [string, string][]), ['Horários', hoursText(f.hours).map((l) => <span key={l} className="block tabular-nums">{l}</span>)]],
    acesso: [['Responsável', f.ownerName], ['Celular', f.ownerPhone], ['E-mail', f.email]],
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col divide-y divide-line border-y border-line">
        {STEPS.filter((s) => s.id !== 'revisao').map((s) => (
          <section key={s.id} aria-labelledby={`rev-${s.id}`} className="py-5">
            <div className="flex items-center justify-between gap-4">
              <h2 id={`rev-${s.id}`} className="font-brand text-lg font-bold">{s.label}</h2>
              <a href={`/cadastro/${s.id}?volta=1`} onClick={onLinkClick} className="-my-2 rounded-control px-3 py-2 text-base font-medium underline underline-offset-4 hover:bg-surface-2">
                Editar<span className="sr-only"> {s.label}</span>
              </a>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-base sm:grid-cols-[9rem_minmax(0,1fr)]">
              {groups[s.id as ApplicationSection].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-fg-2 max-sm:-mb-2.5">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div data-field="agreed" className="flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-start gap-3 text-base text-pretty">
          <Checkbox className="mt-0.5" checked={agreed} onCheckedChange={onAgree} aria-invalid={agreeError || undefined} aria-describedby={agreeError ? 'aceite-erro' : undefined} />
          Posso representar esta empresa e os dados acima estão certos.
        </label>
        {agreeError && <p id="aceite-erro" className="text-sm text-danger-text">Marque esta opção para {hasAccount ? 'enviar de novo' : 'enviar'}.</p>}
      </div>
      {applications.mode === 'demo' && <p className="text-sm text-fg-2">Demonstração: o cadastro não é enviado a ninguém e fica só neste navegador.</p>}
    </div>
  );
}
