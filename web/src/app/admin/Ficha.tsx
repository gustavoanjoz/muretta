// Ficha de um cadastro: conferência com a Receita, dados enviados e a decisão.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminApi, ApplicationDetail, Decision } from '@/lib/api/admin';
import type { ApplicationSection } from '@/lib/api/applications';
import { Button } from '@/components/lime/ui/button';
import { ErrorState } from '@/components/lime/ui/error-state';
import { Skeleton } from '@/components/lime/ui/skeleton';
import { useToast } from '@/components/lime/ui/toast';
import { ArrowLeft, Checkmark, Icon, Launch, WarningFilled } from '@/components/lime/icon';
import { mapsUrl } from '../lib/format';
import { navigate, onLinkClick } from '../lib/router';
import { STEPS } from '../cadastro/form';
import { addressText, summarize, SummaryList } from '../cadastro/resumo';
import { ApproveDialog, ChangesDialog, RejectDialog } from './Decisoes';
import { waiting } from './tempo';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const label = (s: ApplicationSection) => STEPS.find((x) => x.id === s)!.label;
const DONE = { approved: 'aprovada', changes_requested: 'avisada do ajuste', rejected: 'recusada' };

export function Ficha({ api, id }: { api: AdminApi; id: string }) {
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [failed, setFailed] = useState<'' | 'not_found' | 'network'>('');
  const [open, setOpen] = useState<'' | Decision['status']>('');
  const [error, setError] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const toast = useToast();

  const load = useCallback(() => {
    setFailed('');
    api.get(id).then(setApp, (e: Error) => setFailed(e.message === 'not_found' ? 'not_found' : 'network'));
  }, [api, id]);
  useEffect(load, [load]);
  const loaded = !!app;
  useEffect(() => { if (loaded) title.current?.focus({ preventScroll: true }); }, [loaded]);

  const decide = async (d: Decision) => {
    setError('');
    try {
      await api.decide(id, d);
      toast.show({ title: `${app!.store_name}: loja ${DONE[d.status]}.` });
      navigate('/admin');
    } catch (e) {
      if ((e as Error).message === 'already_decided') {
        setOpen('');
        load();
        toast.show({ title: 'Outra pessoa da equipe já decidiu este cadastro.' });
      } else {
        setError('Não foi possível salvar a decisão. Confira a internet e tente de novo.');
      }
    }
  };
  const close = () => { setOpen(''); setError(''); };

  if (failed) {
    return (
      <main className="mx-auto w-full max-w-md px-4 pt-16">
        {failed === 'network'
          ? <ErrorState title="Não foi possível abrir o cadastro" description="Confira a internet e tente de novo." onRetry={load} />
          : <ErrorState title="Cadastro não encontrado" description="Ele pode ter sido apagado, ou o endereço está errado." onRetry={() => navigate('/admin')} retryLabel="Ver a fila" />}
      </main>
    );
  }
  if (!app) return <main aria-busy="true" aria-label="Carregando" className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6"><Skeleton shape="block" className="h-96" /></main>;

  const groups = summarize(app.input, 'lg');
  const a = app.input.address;
  const reviewing = app.status === 'in_review';

  return (
    <>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6">
        <div className="flex flex-col items-start gap-3">
          <a href="/admin" onClick={onLinkClick} className="-ms-2 inline-flex min-h-10 items-center gap-2 rounded-control px-2 text-sm font-medium text-fg-2 hover:text-fg"><Icon icon={ArrowLeft} size={16} />Cadastros de loja</a>
          <h1 ref={title} tabIndex={-1} className="font-brand text-2xl leading-tight font-bold text-balance outline-none">{app.store_name}</h1>
          <p className="text-base text-fg-2 tabular-nums">Protocolo {app.code}, enviado {waiting(app.submitted_at)}</p>
        </div>

        {!reviewing && (
          <Note title={app.status === 'approved' ? 'Loja aprovada' : app.status === 'rejected' ? 'Cadastro recusado' : 'Esperando a loja corrigir'}>
            {app.reject_reason && <p>{app.reject_reason}</p>}
            {app.requests.map((r) => <p key={r.section}><strong className="font-medium">{label(r.section)}:</strong> {r.message}</p>)}
          </Note>
        )}
        {reviewing && !!app.last_requests?.length && (
          <Note title="A loja corrigiu e enviou de novo. O que foi pedido:">
            {app.last_requests.map((r) => <p key={r.section}><strong className="font-medium">{label(r.section)}:</strong> {r.message}</p>)}
          </Note>
        )}

        <Registry app={app} />

        <div className="flex flex-col divide-y divide-line border-y border-line">
          {STEPS.filter((s) => s.id !== 'revisao').map((s) => (
            <section key={s.id} aria-labelledby={`f-${s.id}`} className="py-5">
              <h2 id={`f-${s.id}`} className="font-brand text-lg font-bold">{s.label}</h2>
              <SummaryList rows={groups[s.id as ApplicationSection]} />
              {s.id === 'endereco' && (
                <a href={mapsUrl([`${a.street}, ${a.number}`, a.district, a.city, a.state, a.cep])} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 text-base font-medium underline underline-offset-4 sm:ms-42">
                  Ver no Google Maps<Icon icon={Launch} size={16} /><span className="sr-only"> (abre em outra aba)</span>
                </a>
              )}
            </section>
          ))}
        </div>
      </main>

      {reviewing && (
        <div className="sticky bottom-0 z-10 border-t border-line bg-page">
          <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:px-6">
            <Button variant="ghost" size="lg" className="sm:-ms-3 sm:me-auto sm:px-4" onClick={() => setOpen('rejected')}>Recusar</Button>
            <Button variant="outline" size="lg" onClick={() => setOpen('changes_requested')}>Pedir ajuste</Button>
            <Button size="lg" className="max-sm:order-first max-sm:col-span-2" onClick={() => setOpen('approved')}>Aprovar loja</Button>
          </div>
        </div>
      )}
      <ApproveDialog open={open === 'approved'} app={app} error={error} onClose={close} onDecide={decide} />
      <ChangesDialog open={open === 'changes_requested'} app={app} error={error} onClose={close} onDecide={decide} />
      <RejectDialog open={open === 'rejected'} app={app} error={error} onClose={close} onDecide={decide} />
    </>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-panel bg-accent-wash p-4 text-base text-pretty">
      <h2 className="font-medium">{title}</h2>
      {children}
    </div>
  );
}

/** Compara o que a loja digitou com a Receita. Diferença não bloqueia: quem decide é a pessoa. */
function Registry({ app }: { app: ApplicationDetail }) {
  const { registry: r, input } = app;
  const rows = r && [
    { k: 'Situação', ok: r.situation === 'ATIVA', theirs: r.situation.charAt(0) + r.situation.slice(1).toLowerCase(), ours: null },
    { k: 'Razão social', ok: plain(r.legal_name) === plain(input.company.legal_name), theirs: r.legal_name, ours: input.company.legal_name },
    { k: 'Endereço', ok: r.cep === input.address.cep && plain(r.number) === plain(input.address.number), theirs: r.address, ours: addressText(input.address) },
  ];
  return (
    <section aria-labelledby="receita" className="flex flex-col gap-3">
      <h2 id="receita" className="font-brand text-lg font-bold">Conferência com a Receita</h2>
      {rows ? (
        <ul className="flex flex-col divide-y divide-line rounded-panel bg-surface px-4">
          {rows.map((x) => (
            <li key={x.k} className="flex items-start gap-3 py-3 text-base">
              <Icon icon={x.ok ? Checkmark : WarningFilled} filled={!x.ok} size={20} className={x.ok ? 'mt-0.5 shrink-0 text-success-text' : 'mt-0.5 shrink-0 text-warn-text'} />
              <div className="min-w-0">
                <p className="font-medium">{x.k}{x.ok ? '' : x.ours ? ' diferente' : ' irregular'}<span className="sr-only">{x.ok ? ', confere' : ''}</span></p>
                <p className="text-pretty text-fg-2">{x.ok || !x.ours ? x.theirs : `Na Receita: ${x.theirs}`}</p>
                {!x.ok && x.ours && <p className="text-pretty text-fg-2">No cadastro: {x.ours}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base text-pretty text-fg-2">
          Não achamos este CNPJ na consulta. Se ele for novo, confira no{' '}
          <a href="https://solucoes.receita.fazenda.gov.br/servicos/cnpjreva/cnpjreva_solicitacao.asp" target="_blank" rel="noopener noreferrer" className="font-medium text-fg underline underline-offset-4">site da Receita<span className="sr-only"> (abre em outra aba)</span></a>.
        </p>
      )}
    </section>
  );
}
