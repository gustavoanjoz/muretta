import { useEffect, useState } from 'react';
import type { Store, StoreHours } from '@/lib/api/types';
import { Avatar } from '@/components/lime/ui/avatar';
import { Button } from '@/components/lime/ui/button';
import { Input } from '@/components/lime/ui/input';
import { Field, FieldDescription, FieldLabel } from '@/components/lime/ui/field';
import { Switch } from '@/components/lime/ui/switch';
import { Dropzone } from '@/components/lime/ui/dropzone';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/lime/ui/tabs';
import { useToast } from '@/components/lime/ui/toast';
import { Icon, Launch, Map as MapIcon, StarFilled } from '@/components/lime/icon';
import { saveStore, useStoreInfo } from '../lib/store';
import { centsToMoney, int, mapsUrl, maskCep, maskCnpj, maskInt, maskMoney, maskPhone, maskTime, moneyToCents } from '../lib/format';

// Abas da configuração: o que muda junto fica junto. Perfil é como a loja aparece no app; Endereço é de onde
// sai a entrega; Entrega são as regras e taxas; Horários é quando a loja recebe pedidos.
const TABS = [
  { id: 'perfil', label: 'Perfil', keys: ['logo', 'name', 'phone', 'cnpj'] },
  { id: 'endereco', label: 'Endereço', keys: ['cep', 'street', 'number', 'district', 'city', 'state'] },
  { id: 'entrega', label: 'Entrega', keys: ['radius', 'prep', 'min', 'fee', 'carFee', 'freeOver'] },
  { id: 'horarios', label: 'Horários', keys: ['hours'] },
] as const;

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

type Form = {
  name: string; phone: string; cnpj: string; cep: string; street: string; number: string; district: string; city: string; state: string;
  radius: string; min: string; fee: string; freeOver: string; carFee: string; prep: string;
  hours: { open: boolean; from: string; to: string }[];
  logo: string | null;
};

function toForm(s: Store): Form {
  return {
    name: s.name, phone: s.phone ?? '', cnpj: s.cnpj ?? '', cep: s.cep, street: s.street, number: s.number, district: s.district, city: s.city, state: s.state,
    radius: String(s.delivery_radius_km), min: centsToMoney(s.min_order_cents), fee: centsToMoney(s.delivery_fee_cents),
    freeOver: centsToMoney(s.free_delivery_over_cents), carFee: centsToMoney(s.car_delivery_fee_cents), prep: String(s.prep_minutes),
    hours: DAYS.map((_, d) => {
      const h = s.hours.find((x) => x.weekday === d);
      return { open: !!h, from: h?.opens_at ?? '08:00', to: h?.closes_at ?? '18:00' };
    }),
    logo: s.logo_url,
  };
}

function toPatch(f: Form): Partial<Store> {
  const hours: StoreHours[] = f.hours.flatMap((h, d) => (h.open ? [{ weekday: d, opens_at: h.from, closes_at: h.to }] : []));
  return {
    name: f.name.trim(), phone: f.phone || null, cnpj: f.cnpj || null, cep: f.cep, street: f.street, number: f.number, district: f.district, city: f.city, state: f.state.toUpperCase(),
    delivery_radius_km: Number(f.radius || '0'), min_order_cents: moneyToCents(f.min), delivery_fee_cents: moneyToCents(f.fee),
    free_delivery_over_cents: f.freeOver ? moneyToCents(f.freeOver) : null, car_delivery_fee_cents: f.carFee ? moneyToCents(f.carFee) : null,
    prep_minutes: Number(f.prep || '0'), hours, logo_url: f.logo,
  };
}

export default function Loja() {
  const store = useStoreInfo();
  const toast = useToast();
  const [f, setF] = useState<Form | null>(null);
  const [pending, setPending] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [tab, setTab] = useState<string>('perfil');

  useEffect(() => { if (store && !f) setF(toForm(store)); }, [store, f]);
  if (!store || !f) return null;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => (p ? { ...p, [k]: v } : p));
  const setHour = (d: number, patch: Partial<Form['hours'][number]>) =>
    setF((p) => (p ? { ...p, hours: p.hours.map((h, i) => (i === d ? { ...h, ...patch } : h)) } : p));
  const dirty = JSON.stringify(toPatch(f)) !== JSON.stringify(toPatch(toForm(store)));
  const saved = toForm(store);
  const tabDirty = (keys: readonly (keyof Form)[]) => keys.some((k) => JSON.stringify(f[k]) !== JSON.stringify(saved[k]));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      const s = await saveStore(toPatch(f));
      setF(toForm(s));
      toast.show({ title: 'Dados da loja salvos. O app já mostra as mudanças.' });
    } finally {
      setPending(false);
    }
  };

  // A foto vira um endereço local para pré-visualizar; com a API real ela sobe para o armazenamento.
  const onLogo = (files: File[]) => {
    setLogoError(null);
    const file = files[0];
    if (file) set('logo', URL.createObjectURL(file));
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pt-6 sm:px-6 lg:pt-8">
      <form onSubmit={save} className="flex flex-col gap-8">
        <header className="flex items-center gap-4">
          <Avatar size="lg" src={f.logo ?? undefined} name={f.name || store.name} />
          <div className="min-w-0">
            <h1 className="truncate font-brand text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">{store.name}</h1>
            <p className="flex items-center gap-1 text-sm text-fg-2">
              {store.rating != null && <><Icon icon={StarFilled} className="text-accent-line" /><span className="tabular-nums">{store.rating.toLocaleString('pt-BR')}</span> · {int(store.reviews)} avaliações · </>}
              {store.is_open ? 'aberta agora' : 'fechada'}
            </p>
          </div>
        </header>

        <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="gap-6">
          <TabsList>
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id}>
                {t.label}
                {tabDirty(t.keys) && <span aria-label="com mudanças não salvas" className="ms-1.5 inline-block size-1.5 rounded-full bg-accent-line" />}
              </TabsTrigger>
            ))}
          </TabsList>

        <TabsContent value="perfil" className="flex flex-col gap-8">
        <section className="flex flex-col gap-4" aria-labelledby="foto">
          <h2 id="foto" className="font-brand text-lg font-bold">Foto da loja</h2>
          <p className="text-sm text-fg-2">Aparece na busca, no carrinho e no pedido. Toda loja precisa de foto para ir ao ar.</p>
          <Dropzone
            accept="image/jpeg,image/png,image/webp"
            maxSize={5 * 1024 * 1024}
            onFiles={onLogo}
            onReject={() => setLogoError('Use uma foto JPG, PNG ou WebP de até 5 MB.')}
            title="Solte a foto da loja aqui"
            hint="JPG, PNG ou WebP, até 5 MB. Quadrada fica melhor."
          />
          {logoError && <p className="text-sm text-danger-text">{logoError}</p>}
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="dados">
          <h2 id="dados" className="font-brand text-lg font-bold">Dados da loja</h2>
          <p className="-mt-2 text-sm text-fg-2">O nome e o telefone aparecem para o cliente no app e no pedido.</p>
          <Field><FieldLabel>Nome no app</FieldLabel><Input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={60} required /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field><FieldLabel>Telefone</FieldLabel><Input type="tel" inputMode="tel" value={f.phone} onChange={(e) => set('phone', maskPhone(e.target.value))} placeholder="(11) 4002-8922" /></Field>
            <Field><FieldLabel>CNPJ</FieldLabel><Input inputMode="numeric" value={f.cnpj} onChange={(e) => set('cnpj', maskCnpj(e.target.value))} placeholder="00.000.000/0000-00" /></Field>
          </div>
        </section>
        </TabsContent>

        <TabsContent value="endereco" className="flex flex-col gap-4">
        <section className="flex flex-col gap-4" aria-labelledby="end">
          <h2 id="end" className="font-brand text-lg font-bold">Endereço da loja</h2>
          <p className="-mt-2 text-sm text-fg-2">É daqui que sai a entrega: o raio e o horário prometido ao cliente contam a partir deste endereço.</p>
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr_7rem]">
            <Field><FieldLabel>CEP</FieldLabel><Input inputMode="numeric" value={f.cep} onChange={(e) => set('cep', maskCep(e.target.value))} /></Field>
            <Field><FieldLabel>Rua</FieldLabel><Input value={f.street} onChange={(e) => set('street', e.target.value)} /></Field>
            <Field><FieldLabel>Número</FieldLabel><Input inputMode="numeric" value={f.number} onChange={(e) => set('number', maskInt(e.target.value, 6))} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_5rem]">
            <Field><FieldLabel>Bairro</FieldLabel><Input value={f.district} onChange={(e) => set('district', e.target.value)} /></Field>
            <Field><FieldLabel>Cidade</FieldLabel><Input value={f.city} onChange={(e) => set('city', e.target.value)} /></Field>
            <Field><FieldLabel>UF</FieldLabel><Input value={f.state} onChange={(e) => set('state', e.target.value.replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase())} /></Field>
          </div>
          <a
            href={mapsUrl([`${f.street}, ${f.number}`, f.district, f.city, f.state, f.cep])}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 w-fit items-center gap-2 rounded-control border border-line px-3 text-sm font-medium hover:bg-surface-2"
          >
            <Icon icon={MapIcon} className="text-accent-line" />Conferir endereço no Google Maps<Icon icon={Launch} size={14} className="text-fg-3" />
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
        </section>
        </TabsContent>

        <TabsContent value="entrega">
        <section className="flex flex-col gap-4" aria-labelledby="entrega">
          <h2 id="entrega" className="font-brand text-lg font-bold">Regras de entrega</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>Raio de entrega (km)</FieldLabel>
              <Input inputMode="numeric" value={f.radius} onChange={(e) => set('radius', maskInt(e.target.value, 2))} className="tabular-nums" />
            </Field>
            <Field>
              <FieldLabel>Tempo de separação (min)</FieldLabel>
              <Input inputMode="numeric" value={f.prep} onChange={(e) => set('prep', maskInt(e.target.value, 3))} className="tabular-nums" />
              <FieldDescription>Somado ao trajeto para prometer o horário ao cliente.</FieldDescription>
            </Field>
            <MoneyField label="Pedido mínimo" value={f.min} onChange={(v) => set('min', v)} />
            <MoneyField label="Taxa de entrega de moto" value={f.fee} onChange={(v) => set('fee', v)} />
            <MoneyField label="Taxa de entrega de carro" value={f.carFee} onChange={(v) => set('carFee', v)} hint="Para itens grandes, como sacos de cimento." />
            <MoneyField label="Frete grátis acima de" value={f.freeOver} onChange={(v) => set('freeOver', v)} hint="Deixe vazio para não oferecer." />
          </div>
        </section>
        </TabsContent>

        <TabsContent value="horarios">
        <section className="flex flex-col gap-3" aria-labelledby="horarios">
          <h2 id="horarios" className="font-brand text-lg font-bold">Horários de funcionamento</h2>
          <p className="text-sm text-fg-2">Fora desses horários a loja some do app sozinha. Para fechar agora, use a chave na barra lateral.</p>
          <ul className="flex flex-col divide-y divide-line rounded-panel bg-surface">
            {f.hours.map((h, d) => (
              <li key={d} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-2">
                <label className="flex w-36 items-center gap-3 text-sm font-medium">
                  <Switch checked={h.open} onCheckedChange={(on) => setHour(d, { open: on })} />
                  {DAYS[d]}
                </label>
                {h.open ? (
                  <span className="flex items-center gap-2 text-sm text-fg-2">
                    <Input size="sm" inputMode="numeric" aria-label={`${DAYS[d]}, abre às`} value={h.from} onChange={(e) => setHour(d, { from: maskTime(e.target.value) })} className="w-20 text-center tabular-nums" />
                    até
                    <Input size="sm" inputMode="numeric" aria-label={`${DAYS[d]}, fecha às`} value={h.to} onChange={(e) => setHour(d, { to: maskTime(e.target.value) })} className="w-20 text-center tabular-nums" />
                  </span>
                ) : (
                  <span className="text-sm text-fg-3">Fechada</span>
                )}
              </li>
            ))}
          </ul>
        </section>
        </TabsContent>
        </Tabs>

        <div className="sticky bottom-16 z-[1] flex items-center justify-end gap-3 border-t border-line bg-page py-3 lg:bottom-0">
          {dirty && <p className="me-auto text-sm text-fg-2">Você tem mudanças não salvas.</p>}
          {dirty && <Button type="button" variant="ghost" onClick={() => setF(toForm(store))}>Descartar</Button>}
          <Button type="submit" size="lg" pending={pending} disabled={!dirty}>Salvar alterações</Button>
        </div>
      </form>
    </main>
  );
}

function MoneyField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <span className="relative block">
        <span aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-fg-3">R$</span>
        <Input inputMode="numeric" value={value} onChange={(e) => onChange(maskMoney(e.target.value))} className="w-full ps-10 tabular-nums" />
      </span>
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}
