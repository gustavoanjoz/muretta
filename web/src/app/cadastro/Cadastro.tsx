// Autocadastro de loja: seis etapas curtas, uma tela por assunto, e a tela de análise depois do envio.
// Fica fora do portal (sem barra lateral, pedidos ou alarme). O rascunho é salvo neste navegador.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { applications, type Application, type ApplicationSection } from '@/lib/api/applications';
import { Button } from '@/components/lime/ui/button';
import { Progress } from '@/components/lime/ui/progress';
import { Skeleton } from '@/components/lime/ui/skeleton';
import {
  AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/lime/ui/alert-dialog';
import { ArrowLeft, CheckmarkFilled, CircleDash, Icon, StepCurrent } from '@/components/lime/icon';
import { cn } from '@/lib/lime/utils';
import { BrandLogo } from '../Brand';
import { navigate, onLinkClick, useLocation } from '../lib/router';
import { clearDraft, EMPTY, loadDraft, saveDraft, savePhoto, STEPS, toInput, validate, type Errors, type Form, type StepId } from './form';
import { StepBody } from './etapas';
import { Review } from './Revisao';
import { Status } from './Situacao';

const TITLES: Record<StepId, string> = {
  empresa: 'Dados da empresa',
  endereco: 'Onde fica a loja',
  loja: 'Como a loja aparece no app',
  entrega: 'Entrega e horários',
  acesso: 'Quem vai usar o portal',
  revisao: 'Confira antes de enviar',
};
const LEADS: Partial<Record<StepId, string>> = {
  empresa: 'Com o CNPJ, buscamos os outros dados para você.',
  endereco: 'As entregas saem daqui. O prazo e o raio contam a partir deste endereço.',
  entrega: 'Você pode mudar tudo isso depois, no portal.',
  acesso: 'Use o e-mail e a senha para entrar no portal quando a loja for aprovada.',
};

export default function Cadastro({ path }: { path: string }) {
  const [app, setApp] = useState<Application | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    applications.current().then(setApp, () => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    const before = document.title;
    document.title = 'Cadastro de loja · Muretta';
    // Campo focado pelo teclado nunca fica escondido atrás da barra de baixo.
    document.documentElement.style.scrollPaddingBottom = '6rem';
    return () => {
      document.title = before;
      document.documentElement.style.scrollPaddingBottom = '';
    };
  }, []);

  const editing = app?.status === 'changes_requested' && path !== '/cadastro';
  if (failed) {
    return (
      <Frame>
        <div role="alert" className="flex flex-col items-start gap-4">
          <h1 className="font-brand text-2xl font-bold">Não foi possível abrir o cadastro</h1>
          <p className="text-fg-2">Confira a internet e tente de novo. O que você já preencheu continua salvo.</p>
          <Button onClick={load}>Tentar de novo</Button>
        </div>
      </Frame>
    );
  }
  if (app === undefined) return <Frame><Skeleton shape="block" className="h-64" /></Frame>;
  if (app && !editing) {
    return (
      <Frame>
        <Status app={app} onChange={setApp} onReset={() => { applications.reset?.(); clearDraft(); setApp(null); navigate('/cadastro/empresa', true); }} />
      </Frame>
    );
  }
  return <Wizard path={path} app={app} onSent={(a) => { setApp(a); navigate('/cadastro', true); }} />;
}

function Frame({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header action={action} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-end px-4 py-8 sm:justify-start sm:px-6 sm:pt-12">{children}</main>
    </div>
  );
}

function Header({ action }: { action?: React.ReactNode }) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line px-4 sm:px-6">
      <a href="/" onClick={onLinkClick} aria-label="Muretta, portal da loja" className="rounded-sm"><BrandLogo className="h-5 w-auto" /></a>
      {action}
    </header>
  );
}

function Wizard({ path, app, onSent }: { path: string; app: Application | null; onSent: (a: Application) => void }) {
  const { params } = useLocation();
  const hasAccount = !!app; // reenvio depois de pedido de ajuste: a conta já existe
  const [f, setF] = useState<Form>(loadDraft);
  const [tried, setTried] = useState<Partial<Record<StepId, boolean>>>({});
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const complete = (id: StepId) => id !== 'revisao' && !Object.keys(validate(id, f, hasAccount)).length;
  const firstOpen = STEPS.findIndex((s) => !complete(s.id));
  const wanted = STEPS.findIndex((s) => path === `/cadastro/${s.id}`);
  // Não dá para pular etapa pelo endereço: abre a primeira que ainda falta preencher.
  const at = wanted < 0 || wanted > firstOpen ? firstOpen : wanted;
  const step = STEPS[at].id;
  const toReview = params.get('volta') === '1';

  useEffect(() => {
    if (wanted !== at) navigate(`/cadastro/${step}`, true);
  }, [wanted, at, step]);
  useEffect(() => { saveDraft(f); }, [f]);

  // Ao trocar de etapa o foco vai para o título, e o leitor de tela anuncia onde a pessoa está.
  const last = useRef(step);
  useEffect(() => {
    if (last.current === step) return;
    last.current = step;
    title.current?.focus({ preventScroll: true });
  }, [step]);

  const patch = useCallback((p: Partial<Form> | ((f: Form) => Partial<Form>)) => {
    setF((prev) => {
      const next = typeof p === 'function' ? p(prev) : p;
      if (next.photo !== undefined) savePhoto(next.photo);
      return { ...prev, ...next };
    });
  }, []);

  const all = validate(step, f, hasAccount);
  // Erro só aparece depois que a pessoa saiu do campo preenchido ou tentou continuar.
  const errors: Errors = tried[step] ? all : Object.fromEntries(Object.entries(all).filter(([k]) => left[k]));

  const onBlur = (e: React.FocusEvent) => {
    const el = e.target as HTMLInputElement;
    const key = el.closest('[data-field]')?.getAttribute('data-field');
    if (key && el.tagName === 'INPUT' && el.type !== 'file' && el.value && !left[key]) setLeft((l) => ({ ...l, [key]: true }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    flushSync(() => setTried((t) => ({ ...t, [step]: true })));
    const first = step === 'revisao' ? (agreed ? undefined : 'agreed') : Object.keys(all)[0];
    if (first) {
      const box = form.current?.querySelector(`[data-field="${first}"]`);
      const target = box?.querySelector<HTMLElement>('[aria-invalid="true"], input:not([aria-hidden="true"]), button, [role="checkbox"], [role="switch"]');
      target?.focus();
      box?.scrollIntoView({ block: 'center' });
      return;
    }
    if (step !== 'revisao') {
      navigate(toReview && firstOpen === STEPS.length - 1 ? '/cadastro/revisao' : `/cadastro/${STEPS[at + 1].id}`);
      return;
    }
    setSending(true);
    setSendError('');
    try {
      const input = toInput(f, hasAccount);
      onSent(app ? await applications.resubmit(app.id, input) : await applications.submit(input));
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      setSendError(
        code === 'cnpj_in_use' ? 'Já existe uma loja com este CNPJ na Muretta. Confira o CNPJ na etapa Empresa.'
        : code === 'email_in_use' ? 'Este e-mail já tem conta na Muretta. Use outro na etapa Acesso ao portal.'
        : 'Não foi possível enviar. Confira a internet e tente de novo. Seus dados continuam salvos.');
      setSending(false);
    }
  };

  const restart = () => {
    clearDraft();
    setF(EMPTY); setTried({}); setLeft({}); setAgreed(false); setResetOpen(false);
    navigate('/cadastro/empresa', true);
  };
  const request = app?.requests.find((r) => r.section === step);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header action={!app && <Button variant="ghost" onClick={() => setResetOpen(true)}>Recomeçar</Button>} />
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col lg:grid lg:grid-cols-[13rem_minmax(0,36rem)] lg:gap-16 lg:pt-12">
        <StepList at={at} firstOpen={firstOpen} complete={complete} />
        <form ref={form} noValidate onSubmit={submit} onBlur={onBlur} className="flex min-w-0 flex-1 flex-col">
          <main className="flex flex-1 flex-col justify-end gap-6 px-4 py-6 sm:justify-start sm:px-6 lg:px-0 lg:pt-0">
            <div className="flex flex-col gap-2">
              <h1 ref={title} tabIndex={-1} className="font-brand text-2xl leading-tight font-bold text-balance outline-none">{TITLES[step]}</h1>
              {LEADS[step] && <p className="text-base text-pretty text-fg-2">{LEADS[step]}</p>}
            </div>
            {request && (
              <div className="rounded-panel bg-accent-wash p-4">
                <h2 className="text-base font-medium">A equipe pediu este ajuste</h2>
                <p className="mt-1 text-base text-pretty">{request.message}</p>
              </div>
            )}
            {step === 'revisao'
              ? <Review f={f} agreed={agreed} onAgree={setAgreed} agreeError={!!tried.revisao && !agreed} hasAccount={hasAccount} />
              : <StepBody step={step as ApplicationSection} f={f} patch={patch} errors={errors} hasAccount={hasAccount} />}
            <p role="alert" className="text-base text-danger-text empty:hidden">{sendError}</p>
          </main>
          <div className="sticky bottom-0 z-10 flex items-center gap-3 border-t border-line bg-page px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-0">
            {at > 0 && (
              <Button type="button" variant="ghost" size="lg" className="-ms-3 px-4" disabled={sending} onClick={() => navigate(`/cadastro/${STEPS[at - 1].id}`)}>
                <Icon icon={ArrowLeft} size={20} />Voltar
              </Button>
            )}
            <Button type="submit" size="lg" pending={sending} className="ms-auto max-sm:flex-1">
              {step !== 'revisao' ? 'Continuar' : app ? 'Enviar de novo' : 'Enviar cadastro'}
            </Button>
          </div>
        </form>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar o que você preencheu?</AlertDialogTitle>
            <AlertDialogDescription>O cadastro volta para o começo, com todos os campos vazios.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Voltar</Button>} />
            <Button variant="destructive" onClick={restart}>Apagar e recomeçar</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StepList({ at, firstOpen, complete }: { at: number; firstOpen: number; complete: (id: StepId) => boolean }) {
  return (
    <>
      <div className="flex flex-col gap-2 px-4 pt-4 sm:px-6 lg:hidden">
        <p className="text-sm text-fg-2 tabular-nums">Etapa {at + 1} de {STEPS.length}</p>
        <Progress value={at + 1} max={STEPS.length} label="Progresso do cadastro" valueText={`Etapa ${at + 1} de ${STEPS.length}`} />
      </div>
      <nav aria-label="Etapas do cadastro" className="hidden lg:block">
        <ol className="sticky top-8 flex flex-col gap-1">
          {STEPS.map((s, i) => {
            const current = i === at;
            const done = complete(s.id);
            const body = (
              <>
                <Icon icon={done ? CheckmarkFilled : current ? StepCurrent : CircleDash} size={20} filled={current} className={done || current ? 'text-accent-line' : 'text-fg-3'} />
                {s.label}{done && <span className="sr-only"> (preenchida)</span>}
              </>
            );
            const cls = cn('flex min-h-10 items-center gap-3 rounded-control px-3 text-sm', current ? 'bg-surface-2 font-medium text-fg' : 'text-fg-2');
            return (
              <li key={s.id}>
                {i <= firstOpen
                  ? <a href={`/cadastro/${s.id}`} onClick={onLinkClick} aria-current={current ? 'step' : undefined} className={cn(cls, !current && 'hover:bg-surface')}>{body}</a>
                  : <span className={cn(cls, 'text-fg-3')}>{body}</span>}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
