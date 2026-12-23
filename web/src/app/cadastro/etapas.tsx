// O conteúdo de cada etapa do cadastro.
import { useEffect, useRef, useState } from 'react';
import type { ApplicationSection } from '@/lib/api/applications';
import { CATEGORIES } from '@/lib/api/categories';
import { Button } from '@/components/lime/ui/button';
import { Checkbox } from '@/components/lime/ui/checkbox';
import { Dropzone } from '@/components/lime/ui/dropzone';
import { maskCep, maskCnpj, maskInt, maskMoney, maskPhone } from '../lib/format';
import { lookupCep, lookupCnpj } from '../lib/consulta';
import { isCep, isCnpj } from '../lib/validate';
import { HoursList } from '../HoursList';
import { TextField } from './campos';
import { maskFee, shrinkPhoto, type Errors, type Form } from './form';

interface StepProps {
  f: Form;
  patch: (p: Partial<Form> | ((f: Form) => Partial<Form>)) => void;
  errors: Errors;
  hasAccount: boolean;
}

export function StepBody({ step, ...p }: StepProps & { step: ApplicationSection }) {
  if (step === 'empresa') return <Company {...p} />;
  if (step === 'endereco') return <Address {...p} />;
  if (step === 'loja') return <StoreFront {...p} />;
  if (step === 'entrega') return <Delivery {...p} />;
  return <Owner {...p} />;
}

/** Uma consulta por vez: digitar de novo cancela a anterior, e resposta atrasada não sobrescreve nada. */
function useLookup() {
  const ctl = useRef<AbortController>(undefined);
  const [note, setNote] = useState('');
  useEffect(() => () => ctl.current?.abort(), []);
  const start = () => {
    ctl.current?.abort();
    ctl.current = new AbortController();
    return ctl.current.signal;
  };
  return { note, setNote, start };
}

function Company({ f, patch, errors }: StepProps) {
  const { note, setNote, start } = useLookup();

  const onCnpj = async (v: string) => {
    const cnpj = maskCnpj(v);
    patch({ cnpj });
    if (cnpj === f.cnpj) return;
    const signal = start();
    setNote('');
    if (!isCnpj(cnpj)) return;
    setNote('Buscando os dados da empresa…');
    const r = await lookupCnpj(cnpj, signal);
    if (signal.aborted) return;
    if (r.status !== 'found') {
      setNote(r.status === 'not_found' ? 'Não achamos este CNPJ na consulta. Se ele é novo, siga preenchendo os campos.' : 'A consulta não respondeu. Preencha os campos abaixo.');
      return;
    }
    const d = r.data;
    // Os dados são deste CNPJ, então trocam os da empresa anterior. O nome no app só entra se estiver vazio.
    patch((p) => ({
      legalName: d.legalName, phone: d.phone || p.phone, storeName: p.storeName || d.tradeName,
      cep: d.cep, street: d.street, number: d.number, complement: d.complement, district: d.district, city: d.city, state: d.state,
    }));
    setNote(d.situation && d.situation !== 'ATIVA'
      ? `Na Receita, este CNPJ aparece como ${d.situation.toLowerCase()}. Regularize antes de enviar, ou a loja pode ser recusada.`
      : 'Dados encontrados. Confira se estão certos.');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <TextField name="cnpj" label="CNPJ" value={f.cnpj} onChange={onCnpj} error={errors.cnpj} placeholder="00.000.000/0000-00" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="tabular-nums" />
        <p role="status" className="text-sm text-fg-2 empty:hidden">{note}</p>
      </div>
      <TextField name="legalName" label="Razão social" value={f.legalName} onChange={(legalName) => patch({ legalName })} error={errors.legalName} autoComplete="organization" maxLength={150} />
      <TextField name="phone" label="Telefone da loja" type="tel" inputMode="tel" value={f.phone} onChange={(v) => patch({ phone: maskPhone(v) })} error={errors.phone} placeholder="(11) 4002-8922" hint="O cliente vê este número no pedido." autoComplete="off" />
    </div>
  );
}

function Address({ f, patch, errors }: StepProps) {
  const { note, setNote, start } = useLookup();

  const onCep = async (v: string) => {
    const cep = maskCep(v);
    patch({ cep });
    if (cep === f.cep) return;
    const signal = start();
    setNote('');
    if (!isCep(cep)) return;
    setNote('Buscando o endereço…');
    const r = await lookupCep(cep, signal);
    if (signal.aborted) return;
    if (r.status !== 'found') {
      setNote(r.status === 'not_found' ? 'Não achamos este CEP. Confira os números ou preencha o endereço.' : 'A consulta não respondeu. Preencha o endereço abaixo.');
      return;
    }
    const d = r.data;
    // CEP único de cidade pequena vem sem rua e bairro: nesse caso fica o que a pessoa digitou.
    patch((p) => ({ street: d.street || p.street, district: d.district || p.district, city: d.city || p.city, state: d.state || p.state }));
    setNote(d.street ? 'Endereço encontrado. Falta o número.' : 'Achamos a cidade. Digite a rua e o bairro.');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <TextField name="cep" label="CEP" inputMode="numeric" value={f.cep} onChange={onCep} error={errors.cep} placeholder="00000-000" autoComplete="postal-code" className="sm:max-w-48" />
        <p role="status" className="text-sm text-fg-2 empty:hidden">{note}</p>
      </div>
      <TextField name="street" label="Rua" value={f.street} onChange={(street) => patch({ street })} error={errors.street} autoComplete="address-line1" maxLength={120} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="number" label="Número" value={f.number} onChange={(v) => patch({ number: v.toUpperCase().replace(/[^0-9A-Z/ -]/g, '').slice(0, 10) })} error={errors.number} hint="Sem número? Digite S/N." autoComplete="off" />
        <TextField name="complement" label="Complemento" optional value={f.complement} onChange={(complement) => patch({ complement })} autoComplete="address-line2" maxLength={100} />
      </div>
      <TextField name="district" label="Bairro" value={f.district} onChange={(district) => patch({ district })} error={errors.district} autoComplete="address-level3" maxLength={80} />
      <div className="grid gap-5 sm:grid-cols-[1fr_7rem]">
        <TextField name="city" label="Cidade" value={f.city} onChange={(city) => patch({ city })} error={errors.city} autoComplete="address-level2" maxLength={80} />
        <TextField name="state" label="Estado" value={f.state} onChange={(v) => patch({ state: v.replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase() })} error={errors.state} placeholder="SP" autoComplete="address-level1" />
      </div>
    </div>
  );
}

function StoreFront({ f, patch, errors }: StepProps) {
  const [photoError, setPhotoError] = useState('');
  const [reading, setReading] = useState(false);

  const onPhoto = async ([file]: File[]) => {
    setPhotoError('');
    setReading(true);
    try {
      patch({ photo: await shrinkPhoto(file) });
    } catch {
      setPhotoError('Não conseguimos abrir esta foto. Tente outra, em JPG ou PNG.');
    } finally {
      setReading(false);
    }
  };
  const toggle = (id: string, on: boolean) =>
    patch((p) => ({ categories: on ? [...p.categories, id] : p.categories.filter((c) => c !== id) }));
  const error = photoError || errors.photo;

  return (
    <div className="flex flex-col gap-6">
      <div data-field="photo" role="group" aria-labelledby="foto-rotulo" aria-describedby="foto-ajuda" className="flex flex-col gap-1.5">
        <p id="foto-rotulo" className="text-base font-medium">Foto da loja</p>
        <Dropzone
          accept="image/jpeg,image/png,image/webp"
          maxSize={15 * 1024 * 1024}
          onFiles={onPhoto}
          onReject={() => setPhotoError('Use uma foto JPG, PNG ou WebP de até 15 MB.')}
          className={f.photo ? 'flex-row justify-start gap-4 p-3 text-start' : 'py-8'}
        >
          {f.photo ? (
            <>
              <img src={f.photo} alt="Foto escolhida para a loja" width={96} height={96} className="size-24 rounded-panel object-cover" />
              <span className="text-base font-medium underline underline-offset-2">{reading ? 'Abrindo a foto…' : 'Trocar foto'}</span>
            </>
          ) : (
            <span className="text-base font-medium underline underline-offset-2">{reading ? 'Abrindo a foto…' : 'Escolher foto'}</span>
          )}
        </Dropzone>
        <p id="foto-ajuda" className={error ? 'text-sm text-danger-text' : 'text-sm text-fg-2'}>
          {error || 'A fachada, de dia, funciona bem. É a primeira coisa que o cliente vê.'}
        </p>
      </div>

      <TextField name="storeName" label="Nome da loja no app" value={f.storeName} onChange={(storeName) => patch({ storeName })} error={errors.storeName} hint="O nome da fachada, que o cliente conhece." maxLength={60} autoComplete="off" />

      <fieldset data-field="categories" aria-describedby={errors.categories ? 'categorias-erro' : undefined}>
        <legend className="text-base font-medium">O que a loja vende</legend>
        <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
          {CATEGORIES.map((c) => (
            <label key={c.id} className="flex min-h-12 cursor-pointer items-center gap-3 text-base">
              <Checkbox checked={f.categories.includes(c.id)} onCheckedChange={(on) => toggle(c.id, on)} aria-invalid={errors.categories ? true : undefined} />
              {c.name}
            </label>
          ))}
        </div>
        {errors.categories && <p id="categorias-erro" className="text-sm text-danger-text">{errors.categories}</p>}
      </fieldset>
    </div>
  );
}

function Delivery({ f, patch, errors }: StepProps) {
  const money = (k: 'min' | 'fee' | 'carFee' | 'freeOver') => (v: string) => patch({ [k]: k === 'fee' ? maskFee(v, maskMoney) : maskMoney(v) });
  return (
    <div className="flex flex-col gap-8">
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <TextField name="radius" label="Entrega até quantos km" inputMode="numeric" value={f.radius} onChange={(v) => patch({ radius: maskInt(v, 2) })} error={errors.radius} placeholder="5" autoComplete="off" />
        <TextField name="prep" label="Minutos para separar" inputMode="numeric" value={f.prep} onChange={(v) => patch({ prep: maskInt(v, 3) })} error={errors.prep} placeholder="20" hint="Do pedido aceito até sair para entrega." autoComplete="off" />
        <TextField name="fee" label="Taxa de entrega" prefix="R$" inputMode="numeric" value={f.fee} onChange={money('fee')} error={errors.fee} placeholder="0,00" hint="De moto. Se for grátis, digite 0." autoComplete="off" />
        <TextField name="carFee" label="Taxa de carro" optional prefix="R$" inputMode="numeric" value={f.carFee} onChange={money('carFee')} placeholder="0,00" hint="Para itens grandes, como sacos de cimento." autoComplete="off" />
        <TextField name="min" label="Pedido mínimo" optional prefix="R$" inputMode="numeric" value={f.min} onChange={money('min')} placeholder="0,00" autoComplete="off" />
        <TextField name="freeOver" label="Frete grátis acima de" optional prefix="R$" inputMode="numeric" value={f.freeOver} onChange={money('freeOver')} placeholder="0,00" autoComplete="off" />
      </div>
      <section data-field="hours" aria-labelledby="horarios" className="flex flex-col gap-3">
        <h2 id="horarios" className="font-brand text-lg font-bold">Quando a loja abre</h2>
        <HoursList size="lg" value={f.hours} errors={errors} onChange={(d, h) => patch((p) => ({ hours: p.hours.map((x, i) => (i === d ? { ...x, ...h } : x)) }))} />
        {errors.hours && <p role="alert" className="text-sm text-danger-text">{errors.hours}</p>}
        <Button type="button" variant="outline" className="self-start" onClick={() => patch((p) => ({ hours: p.hours.map((h, d) => (d >= 2 && d <= 5 ? { ...p.hours[1] } : h)) }))}>
          Repetir a segunda até sexta
        </Button>
      </section>
    </div>
  );
}

function Owner({ f, patch, errors, hasAccount }: StepProps) {
  return (
    <div className="flex flex-col gap-5">
      <TextField name="ownerName" label="Nome completo do responsável" value={f.ownerName} onChange={(ownerName) => patch({ ownerName })} error={errors.ownerName} autoComplete="name" maxLength={100} />
      <TextField name="ownerPhone" label="Celular" type="tel" inputMode="tel" value={f.ownerPhone} onChange={(v) => patch({ ownerPhone: maskPhone(v) })} error={errors.ownerPhone} placeholder="(11) 98765-4321" hint="Só a equipe da Muretta usa, se precisar falar com você." autoComplete="tel-national" />
      <TextField name="email" label="E-mail" type="email" inputMode="email" value={f.email} onChange={(email) => patch({ email: email.trim() })} error={errors.email} hint="O resultado da análise chega neste e-mail." autoComplete="email" spellCheck={false} />
      {!hasAccount && <TextField name="password" label="Crie uma senha" type="password" value={f.password} onChange={(password) => patch({ password })} error={errors.password} hint="Pelo menos 8 caracteres." autoComplete="new-password" maxLength={128} />}
    </div>
  );
}
