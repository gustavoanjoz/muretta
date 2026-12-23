// As três decisões da equipe. Cada diálogo diz o que a loja vai receber antes de confirmar.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { ApplicationDetail, Decision } from '@/lib/api/admin';
import type { ApplicationSection } from '@/lib/api/applications';
import { Button } from '@/components/lime/ui/button';
import { Checkbox } from '@/components/lime/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/lime/ui/dialog';
import { Field, FieldDescription, FieldLabel } from '@/components/lime/ui/field';
import { Textarea } from '@/components/lime/ui/textarea';
import { STEPS } from '../cadastro/form';

interface Props { open: boolean; app: ApplicationDetail; error: string; onClose: () => void; onDecide: (d: Decision) => Promise<void> }

const SECTIONS = STEPS.filter((s): s is { id: ApplicationSection; label: string } => s.id !== 'revisao');

/** O conteúdo só existe com o diálogo aberto, então cada abertura começa limpa. */
function Shell({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}><DialogContent>{children}</DialogContent></Dialog>;
}

function DecisionForm({ title, text, action, danger, error, build, onClose, onDecide, children }: {
  title: string; text: string; action: string; danger?: boolean; children?: ReactNode;
  /** Devolve null quando falta preencher algo; os erros já aparecem nos campos. */
  build: () => Decision | null;
} & Pick<Props, 'error' | 'onClose' | 'onDecide'>) {
  const [pending, setPending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const d = flushSync(build);
    if (!d) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setPending(true);
    await onDecide(d);
    setPending(false);
  };
  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="text-base text-pretty">{text}</DialogDescription>
      </DialogHeader>
      {children}
      <p role="alert" className="text-base text-danger-text empty:hidden">{error}</p>
      <DialogFooter>
        <Button type="button" variant="outline" size="lg" disabled={pending} onClick={onClose}>Voltar</Button>
        <Button type="submit" size="lg" variant={danger ? 'destructive' : 'primary'} pending={pending}>{action}</Button>
      </DialogFooter>
    </form>
  );
}

function Message({ label, value, onChange, error, hint }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string }) {
  return (
    <Field invalid={!!error}>
      <FieldLabel className="text-base">{label}</FieldLabel>
      <Textarea size="lg" autoGrow maxLength={400} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-required />
      {(error || hint) && <FieldDescription className={error ? 'text-sm text-danger-text' : 'text-sm text-fg-2'}>{error ?? hint}</FieldDescription>}
    </Field>
  );
}

export function ApproveDialog({ open, app, ...p }: Props) {
  return (
    <Shell open={open} onClose={p.onClose}>
      <DecisionForm
        {...p}
        title={`Aprovar ${app.store_name}?`}
        text={`A loja recebe um e-mail e já pode cadastrar os produtos. No app, ela começa fechada e só aparece quando o lojista abrir.`}
        action="Aprovar loja"
        build={() => ({ status: 'approved' })}
      />
    </Shell>
  );
}

export function ChangesDialog({ open, ...p }: Props) {
  return <Shell open={open} onClose={p.onClose}><Changes {...p} /></Shell>;
}

function Changes({ app: _app, ...p }: Omit<Props, 'open'>) {
  const [picked, setPicked] = useState<Partial<Record<ApplicationSection, string>>>({});
  const [tried, setTried] = useState(false);
  const none = !Object.keys(picked).length;
  return (
    <DecisionForm
      {...p}
      title="O que a loja precisa ajustar?"
      text="Ela recebe cada recado junto da etapa certa do cadastro."
      action="Enviar para a loja"
      build={() => {
        setTried(true);
        if (none || Object.values(picked).some((m) => !m.trim())) return null;
        return { status: 'changes_requested', requests: SECTIONS.filter((s) => s.id in picked).map((s) => ({ section: s.id, message: picked[s.id]!.trim() })) };
      }}
    >
      <fieldset aria-describedby={tried && none ? 'ajuste-erro' : undefined} className="flex flex-col">
        <legend className="sr-only">Partes do cadastro</legend>
        {SECTIONS.map((s) => {
          const on = s.id in picked;
          return (
            <div key={s.id}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base">
                <Checkbox
                  checked={on}
                  aria-invalid={tried && none ? true : undefined}
                  onCheckedChange={(v) => setPicked((o) => { const n = { ...o }; if (v) n[s.id] = ''; else delete n[s.id]; return n; })}
                />
                {s.label}
              </label>
              {on && (
                <div className="ps-8 pb-3">
                  <Message
                    label={`Recado sobre ${s.label}`}
                    value={picked[s.id]!}
                    onChange={(v) => setPicked((o) => ({ ...o, [s.id]: v }))}
                    error={tried && !picked[s.id]!.trim() ? 'Escreva o que está errado e como corrigir.' : undefined}
                  />
                </div>
              )}
            </div>
          );
        })}
        {tried && none && <p id="ajuste-erro" className="text-sm text-danger-text">Marque pelo menos uma parte.</p>}
      </fieldset>
    </DecisionForm>
  );
}

export function RejectDialog({ open, ...p }: Props) {
  return <Shell open={open} onClose={p.onClose}><Reject {...p} /></Shell>;
}

function Reject({ app, ...p }: Omit<Props, 'open'>) {
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  return (
    <DecisionForm
      {...p}
      danger
      title={`Recusar ${app.store_name}?`}
      text="Recusar encerra este cadastro. Se der para corrigir, volte e use Pedir ajuste."
      action="Recusar cadastro"
      build={() => {
        setTried(true);
        return reason.trim() ? { status: 'rejected', reject_reason: reason.trim() } : null;
      }}
    >
      <Message label="Motivo" value={reason} onChange={setReason} hint="A loja lê este texto." error={tried && !reason.trim() ? 'Escreva o motivo da recusa.' : undefined} />
    </DecisionForm>
  );
}
