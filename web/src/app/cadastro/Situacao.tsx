// Depois do envio: em análise, ajuste pedido, aprovada ou recusada.
import { useEffect, useRef } from 'react';
import { applications, type Application, type ApplicationStatus } from '@/lib/api/applications';
import { Button } from '@/components/lime/ui/button';
import { Segmented, SegmentedItem } from '@/components/lime/ui/segmented';
import { CheckmarkFilled, Edit, Icon, Time, WarningFilled } from '@/components/lime/icon';
import { navigate, onLinkClick } from '../lib/router';
import { STEPS } from './form';

const when = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const VIEW: Record<ApplicationStatus, { icon: typeof Time; title: string }> = {
  in_review: { icon: Time, title: 'Cadastro em análise' },
  changes_requested: { icon: Edit, title: 'Falta ajustar o cadastro' },
  approved: { icon: CheckmarkFilled, title: 'Loja aprovada' },
  rejected: { icon: WarningFilled, title: 'Cadastro recusado' },
};

export function Status({ app, onChange, onReset }: { app: Application; onChange: (a: Application) => void; onReset: () => void }) {
  const { icon, title } = VIEW[app.status];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-3">
        <Icon icon={icon} size={32} filled className={app.status === 'rejected' ? 'text-danger-text' : 'text-accent-line'} />
        <h1 ref={heading} tabIndex={-1} className="font-brand text-2xl leading-tight font-bold text-balance outline-none">{title}</h1>
        <p className="text-base text-pretty text-fg-2">
          {app.status === 'in_review' && <>Recebemos os dados de <strong className="font-medium text-fg">{app.store_name}</strong>. A resposta chega em <span className="wrap-anywhere">{app.owner_email}</span> e também aparece aqui.</>}
          {app.status === 'changes_requested' && <>A equipe conferiu <strong className="font-medium text-fg">{app.store_name}</strong> e pediu as mudanças abaixo. O resto está certo.</>}
          {app.status === 'approved' && <><strong className="font-medium text-fg">{app.store_name}</strong> já pode usar o portal. Cadastre os produtos e abra a loja quando estiver pronta para receber pedidos.</>}
          {app.status === 'rejected' && <>Não vamos seguir com <strong className="font-medium text-fg">{app.store_name}</strong>. {app.reject_reason}</>}
        </p>
      </div>

      {app.status === 'changes_requested' && (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {app.requests.map((r) => {
            const label = STEPS.find((s) => s.id === r.section)?.label;
            return (
              <li key={r.section} className="flex flex-col items-start gap-2 py-4">
                <h2 className="text-base font-medium">{label}</h2>
                <p className="text-base text-pretty text-fg-2">{r.message}</p>
                <a href={`/cadastro/${r.section}?volta=1`} onClick={onLinkClick} className="py-1 text-base font-medium underline underline-offset-4">Corrigir<span className="sr-only"> {label}</span></a>
              </li>
            );
          })}
        </ul>
      )}

      {app.status === 'approved' && <Button size="lg" className="self-start max-sm:w-full" onClick={() => navigate('/catalogo')}>Cadastrar produtos</Button>}

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-base">
        <dt className="text-fg-2">Protocolo</dt><dd className="tabular-nums">{app.code}</dd>
        <dt className="text-fg-2">Enviado em</dt><dd className="tabular-nums">{when.format(new Date(app.submitted_at))}</dd>
      </dl>

      {applications.simulate && (
        <section aria-labelledby="demo" className="flex flex-col items-start gap-3 rounded-panel bg-surface p-4">
          <h2 id="demo" className="text-base font-medium">Demonstração</h2>
          <p className="text-sm text-pretty text-fg-2">O cadastro não foi enviado a ninguém. Veja como a loja recebe cada resposta da equipe:</p>
          <Segmented aria-label="Resposta da equipe" size="sm" className="max-w-full" value={app.status} onValueChange={(v) => applications.simulate!(v as ApplicationStatus).then(onChange)}>
            <SegmentedItem value="in_review">Análise</SegmentedItem>
            <SegmentedItem value="changes_requested">Ajuste</SegmentedItem>
            <SegmentedItem value="approved">Aprovada</SegmentedItem>
            <SegmentedItem value="rejected">Recusada</SegmentedItem>
          </Segmented>
          <Button variant="outline" onClick={onReset}>Começar outro cadastro</Button>
        </section>
      )}
    </div>
  );
}
